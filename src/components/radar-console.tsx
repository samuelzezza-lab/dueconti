"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { localDateISO } from "@/lib/local-date";

type Service = { id: string; nome: string; categoria: string; numero_operatori: number; numero_prezzi: number };
const CATEGORIES = [{id:"sanita",name:"Sanità"},{id:"dentisti",name:"Dentisti"},{id:"veterinari",name:"Veterinari"},{id:"auto",name:"Auto"},{id:"casa",name:"Casa"},{id:"energia",name:"Luce e gas"}] as const;
type RadarEvent = {
  id: string; tipo: string; titolo: string; messaggio: string;
  valore_precedente: Record<string, unknown> | null;
  valore_nuovo: Record<string, unknown>;
  creato_il: string; letto_il: string | null;
};
type Monitor = {
  id: string; servizio_id: string; comune: string | null; provincia: string | null;
  prezzo_massimo: number | null; data_limite: string | null; attivo: boolean;
};

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_OPERATOR_SUPABASE_URL || "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_OPERATOR_SUPABASE_PUBLISHABLE_KEY || "";
const API = SUPABASE_URL ? `${SUPABASE_URL}/functions/v1/radar-api` : "";
const TOKEN_KEY = "radar-italia-access-token-v1";

async function callRadar(payload: Record<string, unknown>) {
  if (!API || !KEY) throw new Error("Il servizio Radar non è ancora configurato su questo ambiente.");
  const response = await fetch(API, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: KEY, Authorization: `Bearer ${KEY}` },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(12000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error ?? "Richiesta non riuscita.");
  return result;
}

const money = (value: unknown) => typeof value === "number"
  ? new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(value)
  : null;

export default function RadarConsole({ services }: { services: Service[] }) {
  const [category, setCategory] = useState<string>(services[0]?.categoria ?? "sanita");
  const categoryServices = services.filter((service) => service.categoria === category);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [city, setCity] = useState("Torino");
  const [province, setProvince] = useState("TO");
  const [maxPrice, setMaxPrice] = useState("");
  const [dateLimit, setDateLimit] = useState("");
  const [today, setToday] = useState("");
  const [token, setToken] = useState("");
  const [monitor, setMonitor] = useState<Monitor | null>(null);
  const [events, setEvents] = useState<RadarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [newToken, setNewToken] = useState("");
  const [restoreCode, setRestoreCode] = useState("");
  const firstLoad = useRef(true);
  const knownEvents = useRef(new Set<string>());

  const refresh = useCallback(async (currentToken: string, notify = false) => {
    const result = await callRadar({ action: "events", access_token: currentToken });
    const incoming = (result.events ?? []) as RadarEvent[];
    if (notify && !firstLoad.current && typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      for (const event of incoming) {
        if (!knownEvents.current.has(event.id)) {
          new Notification(event.titolo, { body: event.messaggio });
        }
      }
    }
    incoming.forEach((event) => knownEvents.current.add(event.id));
    firstLoad.current = false;
    setMonitor(result.monitor as Monitor);
    setEvents(incoming);
  }, []);

  useEffect(() => {
    setToday(localDateISO());
    const saved = window.localStorage.getItem(TOKEN_KEY);
    if (saved) {
      setToken(saved);
      refresh(saved).catch(() => {
        window.localStorage.removeItem(TOKEN_KEY);
        setToken("");
        setError("Il Radar salvato non è più disponibile. Puoi crearne uno nuovo.");
      });
    }
  }, [refresh]);

  useEffect(() => {
    if (!token) return;
    const timer = window.setInterval(() => {
      refresh(token, true).catch(() => undefined);
    }, 60000);
    return () => window.clearInterval(timer);
  }, [token, refresh]);

  async function createMonitor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true); setError(""); setMessage(""); setNewToken("");
    try {
      if ("Notification" in window && Notification.permission === "default") {
        await Notification.requestPermission();
      }
      const result = await callRadar({
        action: "create", servizio_id: serviceId, comune: city, provincia: province,
        prezzo_massimo: maxPrice || null, data_limite: dateLimit || null,
        ribasso_minimo_percent: 0,
      });
      setToken(result.access_token);
      setNewToken(result.access_token);
      setMonitor(result.monitor as Monitor);
      setEvents([]);
      knownEvents.current.clear();
      firstLoad.current = true;
      window.localStorage.setItem(TOKEN_KEY, result.access_token);
      setMessage("Radar attivato. Da questo momento registreremo le variazioni verificate disponibili.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Non è stato possibile attivare il Radar.");
    } finally { setLoading(false); }
  }

  async function restoreMonitor() {
    const candidate = restoreCode.trim();
    if (candidate.length < 40) { setError("Inserisci il codice di recupero completo."); return; }
    setLoading(true); setError(""); setMessage("");
    try {
      await refresh(candidate);
      setToken(candidate);
      window.localStorage.setItem(TOKEN_KEY, candidate);
      setRestoreCode("");
      setMessage("Monitoraggio recuperato correttamente.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Codice di recupero non valido.");
    } finally { setLoading(false); }
  }

  async function stopMonitor() {
    if (!token) return;
    setLoading(true); setError("");
    try {
      await callRadar({ action: "delete", access_token: token });
      window.localStorage.removeItem(TOKEN_KEY);
      setToken(""); setMonitor(null); setEvents([]); setNewToken("");
      setMessage("Monitoraggio eliminato.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Operazione non riuscita.");
    } finally { setLoading(false); }
  }

  async function copyToken() {
    if (!newToken) return;
    await navigator.clipboard.writeText(newToken);
    setMessage("Codice copiato.");
  }

  const selectedService = services.find((service) => service.id === monitor?.servizio_id);
  function changeCategory(value: string) { setCategory(value); setServiceId(services.find((service) => service.categoria === value)?.id ?? ""); }

  return (
    <div className="space-y-7">
      {!token ? (
        <form onSubmit={createMonitor} className="panel space-y-5 p-5 md:p-7">
          <div>
            <p className="eyebrow">Crea il tuo monitoraggio</p>
            <h2 className="mt-2 text-xl font-extrabold text-slate-900">Cosa vuoi che controlliamo?</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Imposta il servizio, la zona e il limite che ti interessa. Il Radar registra solo cambiamenti basati su dati verificati.</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm font-bold text-slate-700">Categoria
              <select className="field mt-2" value={category} onChange={(e) => changeCategory(e.target.value)}>{CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            </label>
            <label className="block text-sm font-bold text-slate-700">Servizio
              <select className="field mt-2" value={serviceId} onChange={(e) => setServiceId(e.target.value)} required disabled={!categoryServices.length}>
                {categoryServices.map((service) => <option key={service.id} value={service.id}>{service.nome} · {service.numero_operatori} operatori verificati</option>)}
              </select>
            </label>
            <label className="block text-sm font-bold text-slate-700">Città
              <input className="field mt-2" value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} required />
            </label>
            <label className="block text-sm font-bold text-slate-700">Provincia
              <input className="field mt-2" value={province} onChange={(e) => setProvince(e.target.value)} maxLength={80} />
            </label>
            <label className="block text-sm font-bold text-slate-700">Prezzo massimo (facoltativo)
              <div className="relative mt-2"><input className="field pr-10" type="number" min="0" max="1000000" step="0.01" placeholder="Es. 120" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} /><span className="absolute right-4 top-3 text-slate-400">€</span></div>
            </label>
            <label className="block text-sm font-bold text-slate-700">Entro quale data? (facoltativa)
              <input className="field mt-2" type="date" min={today} value={dateLimit} onChange={(e) => setDateLimit(e.target.value)} />
            </label>
          </div>
          <div className="rounded-xl bg-blue-50 p-4 text-sm leading-6 text-blue-900">
            <strong>Gratis e senza account.</strong> Il codice di accesso viene conservato nel browser. Salvalo anche altrove se vuoi recuperare il monitoraggio da un altro dispositivo.
          </div>
          <button className="primary w-full md:w-auto" disabled={loading || !serviceId || !categoryServices.length}>{loading ? "Attivazione in corso…" : "Attiva il Radar →"}</button>
          <div className="border-t border-slate-200 pt-4">
            <label className="block text-sm font-bold text-slate-700">Hai già un codice Radar? Recupera il monitoraggio
              <input className="field mt-2 font-mono text-xs" value={restoreCode} onChange={(e) => setRestoreCode(e.target.value)} placeholder="Incolla qui il codice di recupero" autoComplete="off" />
            </label>
            <button type="button" onClick={restoreMonitor} disabled={loading || restoreCode.trim().length < 40} className="mt-3 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 disabled:opacity-50">Recupera Radar</button>
          </div>
          {!categoryServices.length && <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">Questa categoria è stata inserita nel catalogo Radar, ma non risultano ancora operatori e prezzi verificati da monitorare. Non mostriamo risultati stimati come se fossero offerte reali.</p>}
        </form>
      ) : (
        <section className="panel space-y-5 p-5 md:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-800"><span className="h-2 w-2 rounded-full bg-emerald-600" /> Monitoraggio attivo</span>
              <h2 className="mt-3 text-xl font-extrabold text-slate-900">{selectedService?.nome ?? "Il tuo Radar"}</h2>
              <p className="mt-1 text-sm text-slate-600">{monitor?.comune}{monitor?.provincia ? ` (${monitor.provincia})` : ""}{monitor?.prezzo_massimo !== null && monitor?.prezzo_massimo !== undefined ? ` · massimo ${money(monitor.prezzo_massimo)}` : ""}</p>
            </div>
            <button type="button" onClick={stopMonitor} disabled={loading} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50">Elimina Radar</button>
          </div>
          <div className="rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">La pagina controlla gli avvisi ogni 60 secondi mentre è aperta. Le notifiche del browser funzionano se hai concesso il permesso. Non inviamo ancora email o notifiche quando il browser è chiuso.</div>
          {newToken && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-extrabold text-amber-950">Salva il codice di recupero</p>
            <p className="mt-1 break-all font-mono text-xs text-amber-900">{newToken}</p>
            <button type="button" onClick={copyToken} className="mt-3 rounded-lg bg-amber-900 px-3 py-2 text-xs font-bold text-white">Copia codice</button>
          </div>}
          <div>
            <div className="flex items-center justify-between gap-3"><h3 className="font-extrabold text-slate-900">Avvisi rilevati</h3><span className="text-xs text-slate-500">{events.length} eventi</span></div>
            {events.length ? <div className="mt-4 space-y-3">{events.map((item) => {
              const price = money(item.valore_nuovo?.importo);
              const date = typeof item.valore_nuovo?.data === "string" ? new Date(item.valore_nuovo.data).toLocaleString("it-IT") : null;
              return <article key={item.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-slate-900">{item.titolo}</strong><time className="text-xs text-slate-500">{new Date(item.creato_il).toLocaleString("it-IT")}</time></div>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.messaggio}</p>
                {price && <p className="mt-2 text-lg font-black text-emerald-700">{price}</p>}
                {date && <p className="mt-2 text-sm font-bold text-blue-700">{date}</p>}
              </article>;
            })}</div> : <div className="mt-4 rounded-xl border border-dashed border-slate-300 p-6 text-center">
              <p className="font-bold text-slate-800">Nessun cambiamento rilevato per ora.</p>
              <p className="mt-1 text-sm leading-6 text-slate-500">Ti mostreremo qui ribassi e disponibilità quando le fonti autorizzate pubblicheranno un aggiornamento verificabile.</p>
            </div>}
          </div>
        </section>
      )}
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {message && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{message}</p>}
    </div>
  );
}
