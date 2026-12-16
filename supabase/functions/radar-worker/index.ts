import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = { "Content-Type": "application/json; charset=utf-8" };
const timedFetch: typeof fetch = (input, init = {}) => fetch(input, { ...init, signal: AbortSignal.timeout(15000) });
const ok = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
const uuid = (v: unknown) => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const numberOrNull = (v: unknown) => v === null || v === undefined || v === "" ? null : Number.isFinite(Number(v)) ? Number(v) : null;

function readPath(value: unknown, path: string): unknown {
  if (!path) return value;
  return path.split(".").reduce((current: any, part) => current && typeof current === "object" ? current[part] : undefined, value);
}

function safeHttpsUrl(value: unknown, baseUrl: string, allowedHosts: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const target = new URL(value);
    const base = new URL(baseUrl);
    const extra = Array.isArray(allowedHosts) ? allowedHosts.filter((x) => typeof x === "string") : [];
    if (target.protocol !== "https:") return null;
    if (target.hostname !== base.hostname && !extra.includes(target.hostname)) return null;
    return target.toString();
  } catch { return null; }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return ok({ error: "Metodo non consentito." }, 405);
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return ok({ error: "Configurazione backend mancante." }, 503);
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: timedFetch } });
  const now = new Date();
  const { data: due, error: listError } = await db.from("radar_fonti")
    .select("id,fonte_id,tipo_connettore,configurazione,intervallo_minuti")
    .eq("abilitata", true)
    .or(`prossimo_controllo_il.is.null,prossimo_controllo_il.lte.${now.toISOString()}`)
    .order("prossimo_controllo_il", { ascending: true, nullsFirst: true })
    .limit(10);
  if (listError) return ok({ error: "Impossibile leggere le fonti da controllare." }, 500);
  if (!due?.length) return ok({ processed: 0, message: "Nessuna fonte autorizzata in scadenza." });

  const results: Array<Record<string, unknown>> = [];
  for (const source of due) {
    const started = new Date();
    const config = (source.configurazione ?? {}) as Record<string, any>;
    const { data: sourceInfo } = await db.from("fonti").select("id,url,stato,riuso_commerciale").eq("id", source.fonte_id).maybeSingle();
    const nextAt = new Date(Date.now() + Math.max(5, Number(source.intervallo_minuti) || 60) * 60000).toISOString();
    const { data: claimed } = await db.from("radar_fonti")
      .update({ ultimo_controllo_il: started.toISOString(), prossimo_controllo_il: nextAt, ultimo_esito: "in_esecuzione", ultimo_errore: null })
      .eq("id", source.id)
      .or(`prossimo_controllo_il.is.null,prossimo_controllo_il.lte.${now.toISOString()}`)
      .select("id").maybeSingle();
    if (!claimed) continue;
    const { data: run } = await db.from("radar_controlli").insert({
      radar_fonte_id: source.id, fonte_id: source.fonte_id, stato: "in_esecuzione", iniziato_il: started.toISOString()
    }).select("id").single();

    let read = 0, inserted = 0, failure: string | null = null;
    try {
      if (!sourceInfo || sourceInfo.stato !== "verificata") throw new Error("Fonte non verificata.");
      if (sourceInfo.riuso_commerciale !== "consentito" || config.riuso_confermato !== true) throw new Error("Riuso commerciale e modalità di acquisizione non ancora autorizzati.");
      if (!["api", "json_feed"].includes(source.tipo_connettore)) throw new Error("Connettore non automatico: configurare API o feed JSON autorizzato.");
      const feedUrl = safeHttpsUrl(config.url ?? sourceInfo.url, sourceInfo.url, config.host_autorizzati);
      if (!feedUrl) throw new Error("URL feed non HTTPS o host non autorizzato.");
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      let response: Response;
      try { response = await fetch(feedUrl, { headers: { Accept: "application/json" }, signal: controller.signal, redirect: "error" }); }
      finally { clearTimeout(timeout); }
      if (!response.ok) throw new Error(`Feed non disponibile (HTTP ${response.status}).`);
      const payload = await response.json();
      const items = readPath(payload, String(config.percorso_elementi ?? ""));
      if (!Array.isArray(items)) throw new Error("Il feed non contiene un array nel percorso configurato.");
      const map = config.mappatura ?? {};
      const autoVerify = config.verifica_automatica === true && config.riuso_confermato === true;
      for (const item of items.slice(0, 500)) {
        read++;
        const serviceId = readPath(item, String(map.operatore_servizio_id ?? ""));
        if (!uuid(serviceId)) continue;
        const { data: service } = await db.from("operatori_servizi").select("id,verificato,stato,operatore_id,sede_id").eq("id", serviceId).maybeSingle();
        if (!service || !service.verificato || service.stato !== "attivo") continue;
        const price = numberOrNull(readPath(item, String(map.prezzo ?? "")));
        const priceMin = numberOrNull(readPath(item, String(map.prezzo_min ?? "")));
        const priceMax = numberOrNull(readPath(item, String(map.prezzo_max ?? "")));
        if (price !== null || priceMin !== null || priceMax !== null) {
          const allowedTypes = ["fisso","range","da","a_partire_da","variabile","gratuito","stimato","su_preventivo"];
          const requestedType = readPath(item, String(map.tipo_prezzo ?? ""));
          const type = allowedTypes.includes(String(requestedType)) ? String(requestedType) : (priceMin !== null || priceMax !== null ? "range" : "fisso");
          const { error } = await db.from("osservazioni_prezzi").insert({
            operatore_servizio_id: serviceId, importo: price, importo_min: priceMin, importo_max: priceMax,
            valuta: "EUR", tipo_prezzo: type, regime: readPath(item, String(map.regime ?? "")) ?? null,
            include: {}, esclude: {}, condizioni: {}, rilevato_il: new Date().toISOString(),
            stato_verifica: autoVerify ? "verificato" : "da_verificare",
            fonte_id: source.fonte_id, fonte_url: feedUrl
          });
          if (!error) inserted++;
        }
        const availability = readPath(item, String(map.data_disponibilita ?? ""));
        if (typeof availability === "string" && !Number.isNaN(Date.parse(availability))) {
          const { error } = await db.from("osservazioni_disponibilita").insert({
            operatore_servizio_id: serviceId,
            tipo: config.disponibilita_reale_confermata === true ? "disponibilita_reale" : "slot_dichiarati",
            data_disponibilita: new Date(availability).toISOString(),
            rilevato_il: new Date().toISOString(),
            stato_verifica: autoVerify && config.disponibilita_reale_confermata === true ? "verificato" : "da_verificare",
            metodologia: "feed_json_autorizzato", fonte_id: source.fonte_id, fonte_url: feedUrl
          });
          if (!error) inserted++;
        }

        const slotStart = readPath(item, String(map.slot_inizio ?? ""));
        const slotKeyValue = readPath(item, String(map.slot_id ?? ""));
        if (autoVerify && config.disponibilita_reale_confermata === true &&
            typeof slotStart === "string" && !Number.isNaN(Date.parse(slotStart))) {
          const slotKey = typeof slotKeyValue === "string" && slotKeyValue.trim()
            ? slotKeyValue.trim().slice(0, 180)
            : new Date(slotStart).toISOString();
          const rawStatus = String(readPath(item, String(map.slot_stato ?? "")) ?? "disponibile").toLowerCase();
          const slotStatus = ["prenotato","booked","reserved","occupato"].includes(rawStatus) ? "prenotato"
            : ["annullato","annullata","cancelled","canceled"].includes(rawStatus) ? "annullato"
            : ["scaduto","expired"].includes(rawStatus) ? "scaduto" : "disponibile";
          const slotEnd = readPath(item, String(map.slot_fine ?? ""));
          const { error } = await db.from("radar_slot").upsert({
            operatore_servizio_id: serviceId,
            fonte_id: source.fonte_id,
            chiave_slot_esterna: slotKey,
            inizio_il: new Date(slotStart).toISOString(),
            fine_il: typeof slotEnd === "string" && !Number.isNaN(Date.parse(slotEnd)) ? new Date(slotEnd).toISOString() : null,
            stato: slotStatus,
            verificato_il: new Date().toISOString(),
            fonte_url: feedUrl,
          }, { onConflict: "operatore_servizio_id,chiave_slot_esterna" });
          if (!error) inserted++;
        }
      }
      await db.from("radar_fonti").update({ ultimo_esito: "completato", ultimo_errore: null }).eq("id", source.id);
    } catch (e) {
      failure = e instanceof Error ? e.message : "Errore non identificato.";
      await db.from("radar_fonti").update({ ultimo_esito: "fallito", ultimo_errore: failure }).eq("id", source.id);
    }
    if (run?.id) await db.from("radar_controlli").update({
      stato: failure ? "fallito" : "completato", terminato_il: new Date().toISOString(),
      elementi_letti: read, elementi_nuovi: inserted, errore: failure
    }).eq("id", run.id);
    results.push({ fonte_id: source.fonte_id, letti: read, inseriti: inserted, errore: failure });
  }
  return ok({ processed: results.length, results });
});
