"use client";

import { useEffect, useMemo, useState } from "react";
import { CATALOGO_PRESTAZIONI } from "@/config/catalogo-prestazioni";
import { TERRITORI_SANITARI } from "@/config/territori-sanitari";

type Classe = "U" | "B" | "D" | "P" | "non-so";
type Modalita = "in_presenza" | "online" | "domicilio";
type Attesa = {
  mediana_giorni: number | null;
  p75_giorni: number | null;
  pct_rispetto_tempi: number | null;
  periodo: string;
  tipo_rilevazione: "ex_ante" | "ex_post" | "non_specificato";
  fonte_url: string;
  aggiornato_il: string;
  stato_dato: "ufficiale" | "stimato" | "demo";
};
type Prezzo = {
  prezzo_euro: number;
  data_rilevazione: string;
  fonte_url: string;
  fonte: string;
  stato_dato: "ufficiale" | "demo";
  struttura_nome: string;
  sponsor: boolean;
};
type Ticket = { tariffa_euro: number; fonte_url: string; aggiornato_il: string };
type Risultato = {
  attesa: Attesa | null;
  prezzi: Prezzo[];
  prezziDa: Prezzo[];
  ticket: Ticket | null;
  error: string | null;
};

const REGIONI: string[] = TERRITORI_SANITARI.map((r) => r.nome);
const DEMO_DATE = "2026-12-09";
const DEMO_SOURCE = "https://github.com/samuelzezza-lab/dueconti";
const DEMO: Record<string, { attesa: Record<Exclude<Classe, "non-so">, [number, number, number]>; ticket: number; prezzo: number; min: number; max: number }> = {
  "cardiologia-prima-visita-ecg": {
    attesa: { U: [2, 3, 94], B: [8, 12, 88], D: [38, 57, 63], P: [82, 115, 91] },
    ticket: 25, prezzo: 120, min: 85, max: 160,
  },
  "ecografia-addome-completo": {
    attesa: { U: [2, 3, 95], B: [9, 13, 86], D: [54, 79, 67], P: [98, 132, 89] },
    ticket: 36.15, prezzo: 105, min: 70, max: 150,
  },
};

function soglia(classe: Classe, tipo: "visita" | "esame") {
  if (classe === "U") return 3;
  if (classe === "B") return 10;
  if (classe === "D") return tipo === "visita" ? 30 : 60;
  if (classe === "P") return 120;
  return null;
}
function euro(value: number | null | undefined) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "Prezzo non disponibile";
  return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(value);
}
function formatDate(value: string | null | undefined) {
  if (!value) return "Data non disponibile";
  const date = new Date(value + (value.length === 10 ? "T12:00:00" : ""));
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("it-IT").format(date);
}
function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export default function ConfrontoClient() {
  const catalogo = useMemo(() => CATALOGO_PRESTAZIONI.filter((p) => p.tipo === "visita" || p.tipo === "esame"), []);
  const [prestazione, setPrestazione] = useState(catalogo.find((p) => p.slug === "cardiologia-prima-visita-ecg")?.slug ?? catalogo[0]?.slug ?? "");
  const [query, setQuery] = useState("");
  const [regione, setRegione] = useState("Piemonte");
  const [comune, setComune] = useState("Torino");
  const [classe, setClasse] = useState<Classe>("D");
  const [modalita, setModalita] = useState<Modalita>("in_presenza");
  const [intento, setIntento] = useState<"pubblico" | "privato">("pubblico");
  const [risultato, setRisultato] = useState<Risultato>({ attesa: null, prezzi: [], prezziDa: [], ticket: null, error: null });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get("prestazione");
    if (slug && catalogo.some((p) => p.slug === slug)) setPrestazione(slug);
    const r = params.get("regione");
    if (r && REGIONI.includes(r)) setRegione(r);
    const c = params.get("comune");
    if (c) setComune(c);
  }, [catalogo]);

  const selezionata = catalogo.find((p) => p.slug === prestazione);
  const filtrate = useMemo(() => {
    const term = query.trim().toLocaleLowerCase("it");
    if (!term) return catalogo.slice(0, 80);
    return catalogo.filter((p) => p.nome.toLocaleLowerCase("it").includes(term) || p.branca.toLocaleLowerCase("it").includes(term) || p.alias.some((a) => a.toLocaleLowerCase("it").includes(term))).slice(0, 80);
  }, [catalogo, query]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      const empty: Risultato = { attesa: null, prezzi: [], prezziDa: [], ticket: null, error: null };
      try {
        if (base && key && selezionata) {
          const headers = { apikey: key, Authorization: "Bearer " + key };
          const get = async <T,>(path: string): Promise<T[]> => {
            const response = await fetch(base + "/rest/v1/" + path, { headers, signal: controller.signal, cache: "no-store" });
            if (!response.ok) throw new Error("Archivio dati temporaneamente non disponibile.");
            return response.json() as Promise<T[]>;
          };
          const prestazioni = await get<{ id: string }>("prestazioni?slug=eq." + encodeURIComponent(selezionata.slug) + "&select=id&limit=1");
          if (prestazioni[0]) {
            const id = prestazioni[0].id;
            const [attese, prezzi, prezziDa, ticket] = await Promise.all([
              classe === "non-so" ? Promise.resolve([]) : get<Attesa & { id: string }>("tempi_attesa?prestazione_id=eq." + id + "&regione=eq." + encodeURIComponent(regione) + "&classe=eq." + classe + "&select=mediana_giorni,p75_giorni,pct_rispetto_tempi,periodo,tipo_rilevazione,fonte_url,aggiornato_il,stato_dato&order=aggiornato_il.desc&limit=1"),
              get<Prezzo>("prezzi_privati_confrontabili?prestazione_id=eq." + id + "&regione=eq." + encodeURIComponent(regione) + "&comune=eq." + encodeURIComponent(comune) + "&modalita=eq." + modalita + "&select=prezzo_euro,data_rilevazione,fonte_url,fonte,stato_dato,struttura_nome,sponsor&order=prezzo_euro.asc"),
              get<Prezzo>("prezzi_privati?prestazione_id=eq." + id + "&modalita=eq." + modalita + "&prezzo_tipo=eq.da&gratuita_promo=eq.false&approvato=eq.true&select=prezzo_euro,data_rilevazione,fonte_url,fonte,stato_dato&order=prezzo_euro.asc"),
              get<Ticket>("tariffe_ssn?prestazione_id=eq." + id + "&regione=eq." + encodeURIComponent(regione) + "&tipo_tariffa=eq.ticket_regionale&select=tariffa_euro,fonte_url,aggiornato_il&order=aggiornato_il.desc&limit=1"),
            ]);
            const safePrices = prezzi.filter((p) => Number.isFinite(Number(p.prezzo_euro)));
            const safeDa = prezziDa.filter((p) => Number.isFinite(Number(p.prezzo_euro)));
            if (active) setRisultato({ attesa: attese[0] ?? null, prezzi: safePrices, prezziDa: safeDa, ticket: ticket[0] ? { ...ticket[0], tariffa_euro: Number(ticket[0].tariffa_euro) } : null, error: null });
            return;
          }
        }
        if (active) setRisultato(empty);
      } catch (error) {
        if (active && !controller.signal.aborted) setRisultato({ ...empty, error: error instanceof Error ? error.message : "Errore di caricamento." });
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; controller.abort(); };
  }, [selezionata, regione, comune, classe, modalita]);

  const demo = regione === "Piemonte" && prestazione in DEMO ? DEMO[prestazione] : null;
  const attesaDemo = demo && classe !== "non-so" ? demo.attesa[classe] : null;
  const medianaPrezzo = median(risultato.prezzi.map((p) => Number(p.prezzo_euro)));
  const medianaAttesa = risultato.attesa?.mediana_giorni ?? (attesaDemo ? attesaDemo[0] : null);
  const p75 = risultato.attesa?.p75_giorni ?? (attesaDemo ? attesaDemo[1] : null);
  const percentuale = risultato.attesa?.pct_rispetto_tempi ?? (attesaDemo ? attesaDemo[2] : null);
  const ticket = risultato.ticket?.tariffa_euro ?? (demo ? demo.ticket : null);
  const prezzo = medianaPrezzo ?? (risultato.prezzi.length === 0 && demo ? demo.prezzo : null);
  const limite = selezionata && (selezionata.tipo === "visita" || selezionata.tipo === "esame") ? soglia(classe, selezionata.tipo) : null;
  const isDemo = risultato.attesa?.stato_dato === "demo" || (!risultato.attesa && !!attesaDemo);
  const prezzoDemo = risultato.prezzi.some((p) => p.stato_dato === "demo") || (risultato.prezzi.length === 0 && !!demo);
  const dataAttesa = risultato.attesa?.aggiornato_il ?? (isDemo ? DEMO_DATE : null);
  const fonteAttesa = risultato.attesa?.fonte_url ?? (isDemo ? DEMO_SOURCE : null);
  const differenzaCosto = prezzo !== null && ticket !== null ? prezzo - ticket : null;
  const verdict = intento === "privato"
    ? "privato"
    : medianaAttesa === null || limite === null
      ? "incerto"
      : medianaAttesa <= limite ? "rispetta" : "non-rispetta";

  const titoloVerdetto = verdict === "rispetta"
    ? "Il pubblico rispetta i tempi: puoi attendere o prenotare nel pubblico."
    : verdict === "non-rispetta"
      ? "Il pubblico non rispetta il tempo massimo della tua classe."
      : verdict === "privato"
        ? "Hai scelto di valutare il privato: ecco i prezzi disponibili, senza raccomandazioni."
        : "Non ci sono dati sufficienti per formulare un verdetto affidabile.";

  return (
    <div className="wrap py-9 sm:py-12">
      <div className="max-w-3xl">
        <p className="eyebrow">Confronto sanità · gratuito</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Pubblico o privato: confronta tempi e costi</h1>
        <p className="mt-4 leading-7 text-slate-600">Inserisci i dati della prescrizione e del territorio. Mostriamo solo numeri disponibili, con fonte, data e indicazione chiara quando un valore è dimostrativo.</p>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[.85fr_1.15fr]">
        <section className="panel p-5 sm:p-6" aria-labelledby="parametri-title">
          <h2 id="parametri-title" className="text-lg font-extrabold">I tuoi parametri</h2>
          <div className="mt-5 space-y-4">
            <label className="block text-sm font-bold" htmlFor="cerca-prestazione">Prestazione</label>
            <input id="cerca-prestazione" className="field" type="search" placeholder="Cerca visita o esame" value={query} onChange={(e) => setQuery(e.target.value)} />
            <label className="block text-sm font-bold" htmlFor="prestazione">Seleziona prestazione</label>
            <select id="prestazione" className="field" value={prestazione} onChange={(e) => setPrestazione(e.target.value)}>
              {filtrate.map((p) => <option key={p.slug} value={p.slug}>{p.nome}</option>)}
            </select>
            <label className="block text-sm font-bold" htmlFor="regione">Regione</label>
            <select id="regione" className="field" value={regione} onChange={(e) => setRegione(e.target.value)}>
              {REGIONI.map((r) => <option key={r}>{r}</option>)}
            </select>
            <label className="block text-sm font-bold" htmlFor="comune">Comune</label>
            <input id="comune" className="field" value={comune} onChange={(e) => setComune(e.target.value)} placeholder="Es. Torino" />
            <label className="block text-sm font-bold" htmlFor="classe">Classe di priorità sulla ricetta</label>
            <select id="classe" className="field" value={classe} onChange={(e) => setClasse(e.target.value as Classe)}>
              <option value="U">U — Urgente (72 ore)</option>
              <option value="B">B — Breve (10 giorni)</option>
              <option value="D">D — Differibile ({selezionata?.tipo === "esame" ? "60" : "30"} giorni)</option>
              <option value="P">P — Programmabile (120 giorni)</option>
              <option value="non-so">Non so / non indicata</option>
            </select>
            <label className="block text-sm font-bold" htmlFor="modalita">Modalità privata da confrontare</label>
            <select id="modalita" className="field" value={modalita} onChange={(e) => setModalita(e.target.value as Modalita)}>
              <option value="in_presenza">In presenza</option>
              <option value="online">Online</option>
              <option value="domicilio">A domicilio</option>
            </select>
            <fieldset>
              <legend className="mb-2 text-sm font-bold">Cosa vuoi valutare?</legend>
              <div className="space-y-2">
                <label className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-3">
                  <input type="radio" name="intento" checked={intento === "pubblico"} onChange={() => setIntento("pubblico")} />
                  <span className="text-sm font-semibold">Verificare il rispetto dei tempi nel pubblico</span>
                </label>
                <label className="flex cursor-pointer gap-3 rounded-xl border border-slate-200 p-3">
                  <input type="radio" name="intento" checked={intento === "privato"} onChange={() => setIntento("privato")} />
                  <span className="text-sm font-semibold">Voglio conoscere anche il costo privato</span>
                </label>
              </div>
            </fieldset>
          </div>
        </section>

        <section className="space-y-5" aria-live="polite">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="eyebrow">Verdetto</p>
              <span className={"rounded-full px-3 py-1 text-xs font-extrabold " + ((isDemo || prezzoDemo) ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700")}>{(isDemo || prezzoDemo) ? "DEMO · non usare come dato reale" : "Dati da archivio"}</span>
            </div>
            <h2 className="mt-3 text-xl font-extrabold leading-snug">{titoloVerdetto}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {verdict === "non-rispetta"
                ? "Contatta prima il CUP e la tua ASL per attivare il percorso di tutela previsto nella Regione. L'accesso a una prestazione in intramoenia o presso una struttura accreditata alle condizioni del ticket dipende dalle regole e dalla procedura regionale: non è un rimborso automatico per una prestazione privata prenotata autonomamente."
                : verdict === "rispetta"
                  ? "Il dato aggregato è entro il tempo di riferimento. Non garantisce che il singolo appuntamento sia disponibile entro la stessa data."
                  : verdict === "privato"
                    ? "Il prezzo privato non è un consiglio né una raccomandazione: valuta prima le alternative e le tutele del servizio pubblico."
                    : "Seleziona una classe nota e attendi una rilevazione ufficiale per il territorio. Non sostituiamo dati mancanti con stime o zeri."}
            </p>
            {limite !== null && <p className="mt-3 text-sm font-bold">Tempo massimo di riferimento: {limite} giorni.</p>}
            {risultato.error && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{risultato.error}</p>}
            {loading && <p className="mt-3 text-sm text-slate-500">Verifica dei dati disponibili…</p>}
            <p className="mt-4 text-xs text-slate-500">
              Fonte attese: {fonteAttesa ? <a className="underline" href={fonteAttesa} target="_blank" rel="noreferrer">{isDemo ? "dataset dimostrativo" : "fonte consultabile"}</a> : "non disponibile"} · Aggiornato: {formatDate(dataAttesa)}
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Metric label="Attesa pubblica tipica · mediana" value={medianaAttesa === null ? "Dato non disponibile" : medianaAttesa + " giorni"} detail={risultato.attesa ? "Periodo " + risultato.attesa.periodo + " · " + risultato.attesa.tipo_rilevazione.replace("_", " ") : isDemo ? "Esempio inventato · DEMO" : "Nessuna rilevazione disponibile"} />
            <Metric label="75° percentile" value={p75 === null ? "Dato non disponibile" : p75 + " giorni"} detail={isDemo ? "Esempio inventato · DEMO" : "Fonte e periodo come sopra"} />
            <Metric label="Rispetto dei tempi" value={percentuale === null ? "Dato non disponibile" : percentuale + "%"} detail="La percentuale riguarda le prime disponibilità proposte, se così definito dalla fonte." />
            <Metric label="Ticket SSN" value={ticket === null ? "Dato non disponibile" : euro(ticket)} detail={risultato.ticket ? "Tariffa regionale · " + formatDate(risultato.ticket.aggiornato_il) : demo ? "Importo puramente dimostrativo · DEMO" : "Non calcolabile senza tariffa regionale ed esenzioni verificate"} />
            <Metric label={"Prezzo privato mediano · " + (modalita === "in_presenza" ? "in presenza" : modalita === "online" ? "online" : "domicilio")} value={prezzo === null ? "Prezzo non disponibile" : euro(prezzo)} detail={risultato.prezzi.length ? risultato.prezzi.length + " prezzi fissi confrontabili" : prezzoDemo ? "Esempio inventato · DEMO" : "Nessun prezzo omogeneo approvato"} />
            <Metric label="Differenza di costo rispetto al ticket" value={differenzaCosto === null ? "Non calcolabile" : euro(differenzaCosto)} detail="Prezzo privato mediano meno ticket disponibile; non include esenzioni personali." />
          </div>

          <div className="panel p-5">
            <h3 className="font-extrabold">Fonti e aggiornamento dei valori</h3>
            <div className="mt-3 space-y-3 text-sm">
              <p><b>Attese:</b> {fonteAttesa ? <a className="underline" href={fonteAttesa} target="_blank" rel="noreferrer">fonte del dato</a> : "fonte non disponibile"} · {formatDate(dataAttesa)}.</p>
              <p><b>Ticket:</b> {risultato.ticket ? <><a className="underline" href={risultato.ticket.fonte_url} target="_blank" rel="noreferrer">fonte tariffaria regionale</a> · {formatDate(risultato.ticket.aggiornato_il)}</> : demo ? <><a className="underline" href={DEMO_SOURCE} target="_blank" rel="noreferrer">dataset DEMO inventato</a> · {formatDate(DEMO_DATE)}</> : "dato e fonte non disponibili"}.</p>
              <div><b>Prezzi fissi inclusi nel confronto:</b>
                {risultato.prezzi.length ? <ul className="mt-2 space-y-2">{risultato.prezzi.map((p, i) => <li key={i} className="flex flex-wrap items-start justify-between gap-2 border-t border-slate-100 pt-2"><span>{p.struttura_nome}{p.sponsor ? " · Sponsor" : ""} — {euro(Number(p.prezzo_euro))}{p.stato_dato === "demo" ? " · DEMO" : ""}<br/><span className="text-xs text-slate-500">Rilevato il {formatDate(p.data_rilevazione)}</span></span><a className="text-xs font-semibold underline" href={p.fonte_url} target="_blank" rel="noreferrer">Fonte</a></li>)}</ul> : <p className="mt-1 text-slate-600">Nessun prezzo fisso approvato per questa prestazione, Comune e modalità.</p>}
              </div>
            </div>
          </div>

          <div className="panel p-5">
            <h3 className="font-extrabold">Prezzi privati “da…”</h3>
            {risultato.prezziDa.length
              ? <ul className="mt-2 space-y-2 text-sm">{risultato.prezziDa.map((p, i) => <li key={i} className="flex flex-wrap justify-between gap-2"><span>Da {euro(Number(p.prezzo_euro))} · {formatDate(p.data_rilevazione)}</span><a className="underline" href={p.fonte_url} target="_blank" rel="noreferrer">Fonte</a></li>)}</ul>
              : <p className="mt-2 text-sm text-slate-600">Nessun prezzo “da…” disponibile per questa modalità. Questi prezzi, quando presenti, sono separati dalle mediane e possono avere condizioni o prestazioni aggiuntive.</p>}
            <p className="mt-3 text-xs text-slate-500">I prezzi fissi confrontati escludono pacchetti, promozioni gratuite e modalità differenti. Gli sponsor non modificano l'ordinamento per prezzo.</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-600">
            <b className="text-slate-800">Differenza di tempo pubblico/privato:</b> non calcolabile senza tempi privati verificati per la stessa prestazione e modalità. Non inventiamo una disponibilità privata “immediata”.
            <p className="mt-2"><b>Affidabilità:</b> {risultato.attesa ? risultato.attesa.tipo_rilevazione.replace("_", " ") + " · periodo " + risultato.attesa.periodo : isDemo ? "DEMO · periodo simulato" : "nessuna rilevazione disponibile"}.</p>
          </div>
        </section>
      </div>

      <p className="mt-7 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        <b>Importante:</b> Radar Sanità è uno strumento informativo, non fornisce diagnosi, consigli medici o consulenza legale. Le soglie indicano i tempi massimi di riferimento della classe e le tutele concrete dipendono dalle disposizioni regionali e aziendali. I dati contrassegnati DEMO sono inventati e non descrivono tempi, tariffe o strutture reali.
      </p>
    </div>
  );
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <article className="panel p-4 sm:p-5">
    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-2 break-words text-xl font-extrabold tracking-tight text-slate-900">{value}</p>
    <p className="mt-2 text-xs leading-5 text-slate-500">{detail}</p>
  </article>;
}
