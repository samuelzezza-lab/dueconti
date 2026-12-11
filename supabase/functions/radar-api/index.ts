import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set(["https://prezzospesa.it", "https://www.prezzospesa.it"]);
const cors = (origin?: string | null) => ({
  ...(origin && allowedOrigins.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "Vary": "Origin",
});
const json = (body: unknown, status = 200, origin?: string | null) =>
  new Response(JSON.stringify(body), { status, headers: cors(origin) });

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function newToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const uuid = (value: unknown) =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  const reply = (body: unknown, status = 200) => json(body, status);
  if (origin && !allowedOrigins.has(origin)) return reply({ error: "Origine non autorizzata." }, 403);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(origin) });
  if (req.method !== "POST") return reply({ error: "Metodo non consentito." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return reply({ error: "Servizio temporaneamente non disponibile." }, 503);

  let body: Record<string, unknown>;
  try {
    if (Number(req.headers.get("content-length") || 0) > 12 * 1024) return reply({ error: "Richiesta troppo grande." }, 413);
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > 12 * 1024) return reply({ error: "Richiesta troppo grande." }, 413);
    body = JSON.parse(raw);
    if (!body || typeof body !== "object" || Array.isArray(body)) return reply({ error: "Richiesta non valida." }, 400);
  } catch {
    return reply({ error: "Richiesta non valida." }, 400);
  }

  const timedFetch: typeof fetch = (input, init = {}) => fetch(input, { ...init, signal: AbortSignal.timeout(15000) });
  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: timedFetch } });
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const fingerprint = await sha256(ip + ":" + (Deno.env.get("RADAR_RATE_SALT") ?? "radar-public-v1"));
  const { error: rateInsertError } = await db.from("radar_api_requests").insert({ fingerprint });
  if (rateInsertError) return reply({ error: "Impossibile verificare la richiesta." }, 503);
  await db.from("radar_api_requests").delete().lt("created_at", new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { count } = await db.from("radar_api_requests").select("id", { count: "exact", head: true })
    .eq("fingerprint", fingerprint).gte("created_at", since);
  if ((count ?? 0) > 20) return reply({ error: "Hai effettuato troppe richieste. Riprova tra qualche minuto." }, 429);

  const action = body.action;
  if (action === "create") {
    if (!uuid(body.servizio_id)) return reply({ error: "Seleziona un servizio valido." }, 400);
    const comune = typeof body.comune === "string" ? body.comune.trim().slice(0, 80) : "";
    const provincia = typeof body.provincia === "string" ? body.provincia.trim().slice(0, 80) : "";
    const maxPrice = body.prezzo_massimo === null || body.prezzo_massimo === "" ? null : Number(body.prezzo_massimo);
    if (maxPrice !== null && (!Number.isFinite(maxPrice) || maxPrice < 0 || maxPrice > 1000000)) {
      return reply({ error: "Il prezzo massimo non è valido." }, 400);
    }
    const minDrop = body.ribasso_minimo_percent === undefined ? 0 : Number(body.ribasso_minimo_percent);
    if (!Number.isFinite(minDrop) || minDrop < 0 || minDrop > 100) return reply({ error: "La soglia di ribasso non è valida." }, 400);
    const dateLimit = typeof body.data_limite === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.data_limite) ? body.data_limite : null;

    const { data: listedService, error: listedError } = await db.from("v_radar_servizi_disponibili")
      .select("id").eq("id", body.servizio_id).maybeSingle();
    if (listedError || !listedService) return reply({ error: "Il servizio non ha operatori verificati disponibili." }, 404);
    const { data: service, error: serviceError } = await db.from("servizi_catalogo")
      .select("id,categoria_id,nome,attivo").eq("id", body.servizio_id).eq("attivo", true).maybeSingle();
    if (serviceError || !service) return reply({ error: "Il servizio selezionato non è disponibile." }, 404);

    const token = newToken();
    const tokenHash = await sha256(token);
    const { data: monitor, error } = await db.from("radar_monitoraggi").insert({
      access_token_hash: tokenHash,
      categoria_id: service.categoria_id,
      servizio_id: service.id,
      comune: comune || null,
      provincia: provincia || null,
      prezzo_massimo: maxPrice,
      ribasso_minimo_percent: minDrop,
      data_limite: dateLimit,
      notifica_in_app: true,
      notifica_email: false,
      attivo: true,
    }).select("id,servizio_id,comune,provincia,prezzo_massimo,data_limite,created_at").single();
    if (error || !monitor) return reply({ error: "Non è stato possibile attivare il Radar." }, 500);
    return reply({ monitor, access_token: token, message: "Radar attivato. Conserva il codice di accesso mostrato: non verrà riproposto." }, 201);
  }

  if (action === "events" || action === "pause" || action === "resume" || action === "delete") {
    if (typeof body.access_token !== "string" || body.access_token.length < 40 || body.access_token.length > 100) {
      return reply({ error: "Codice di accesso non valido." }, 401);
    }
    const tokenHash = await sha256(body.access_token);
    const { data: monitor } = await db.from("radar_monitoraggi")
      .select("id,servizio_id,comune,provincia,prezzo_massimo,data_limite,attivo,created_at")
      .eq("access_token_hash", tokenHash).maybeSingle();
    if (!monitor) return reply({ error: "Radar non trovato o codice non valido." }, 404);

    if (action === "events") {
      const { data: events, error } = await db.from("radar_eventi")
        .select("id,tipo,titolo,messaggio,valore_precedente,valore_nuovo,creato_il,letto_il")
        .eq("monitoraggio_id", monitor.id).order("creato_il", { ascending: false }).limit(50);
      if (error) return reply({ error: "Non è stato possibile caricare gli avvisi." }, 500);
      return reply({ monitor, events: events ?? [] });
    }
    if (action === "pause" || action === "resume") {
      const { error } = await db.from("radar_monitoraggi").update({ attivo: action === "resume", updated_at: new Date().toISOString() }).eq("id", monitor.id);
      if (error) return reply({ error: "Non è stato possibile aggiornare il Radar." }, 500);
      return reply({ success: true, active: action === "resume" });
    }
    const { error } = await db.from("radar_monitoraggi").delete().eq("id", monitor.id);
    if (error) return reply({ error: "Non è stato possibile eliminare il Radar." }, 500);
    return reply({ success: true });
  }

  return reply({ error: "Azione non riconosciuta." }, 400);
});
