"use client";

import { useEffect, useMemo, useState } from "react";
import { estimateFixedSellerCost, type EnergyOfferData } from "@/lib/energy-offers";

type EnergyEvent = { id: string; tipo: string; data_fonte: string; created_at: string };
type EnergyMonitor = { token: string; status: string; events: EnergyEvent[] };
const storageKey = (offer: EnergyOfferData) => "radar-energy:" + offer.commodity + ":" + offer.codice_offerta + ":" + offer.partita_iva_venditore;
async function energyRadarCall(action: string, payload: Record<string,string> = {}) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!base || !anon) throw new Error("Radar non configurato");
  const response = await fetch(base + "/functions/v1/energia-radar-api", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: anon, Authorization: "Bearer " + anon },
    body: JSON.stringify({ action, ...payload }),
    signal: AbortSignal.timeout(12000),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Operazione Radar non riuscita");
  return result;
}

const euro = (value: number) => new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
const typeLabel = (code: string | null) => ({ "01": "Prezzo fisso", "02": "Prezzo variabile", "03": "Flat", "04": "Mista" } as Record<string,string>)[code ?? ""] ?? "Condizioni non specificate";
const commodityLabel = (code: string) => code === "E" ? "Luce" : code === "G" ? "Gas" : "Luce + gas";

export default function EnergyOfferComparator({ offers: initialOffers }: { offers: EnergyOfferData[] }) {
  const [commodity, setCommodity] = useState<"E" | "G" | "D" | "all">("all");
  const [offerType, setOfferType] = useState<"all" | "01" | "02" | "03" | "04">("all");
  const [kwh, setKwh] = useState("2700");
  const [smc, setSmc] = useState("1400");
  const [offers,setOffers] = useState<EnergyOfferData[]>(initialOffers);
  const [totalCount,setTotalCount] = useState(initialOffers.length);
  const [loading,setLoading] = useState(false);
  const [loadingMore,setLoadingMore] = useState(false);
  const [loadError,setLoadError] = useState<string|null>(null);
  const [monitors, setMonitors] = useState<Record<string,EnergyMonitor>>({});
  const [monitorLoading, setMonitorLoading] = useState<string | null>(null);
  const [monitorError, setMonitorError] = useState<string | null>(null);
  const kwhValue = Number(kwh), smcValue = Number(smc);
  const validKwh = Number.isFinite(kwhValue) && kwhValue >= 0 && kwhValue <= 100000;
  const validSmc = Number.isFinite(smcValue) && smcValue >= 0 && smcValue <= 100000;
  const results = useMemo(() => offers.filter((offer) => (commodity === "all" || offer.commodity === commodity) && (offerType === "all" || offer.tipo_prezzo === offerType))
    .map((offer) => ({ offer, estimate: validKwh && validSmc ? estimateFixedSellerCost(offer, kwhValue, smcValue) : null }))
    .sort((a,b) => a.estimate && b.estimate ? a.estimate.annualTotal-b.estimate.annualTotal : a.estimate ? -1 : b.estimate ? 1 : (a.offer.nome_offerta ?? "").localeCompare(b.offer.nome_offerta ?? "", "it")),
  [offers,commodity,offerType,kwhValue,smcValue,validKwh,validSmc]);

  const visibleResults = results;

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({commodity,tipo_prezzo:offerType,offset:"0",limit:"30"});
    setOffers([]); setTotalCount(0); setLoading(true); setLoadError(null);
    fetch("/api/energia/offerte?"+params.toString(),{cache:"no-store",signal:AbortSignal.timeout(12000)})
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.error || "Caricamento offerte non riuscito."); return data as {offers:EnergyOfferData[];total:number}; })
      .then(data => { if (!cancelled) { setOffers(data.offers); setTotalCount(data.total); } })
      .catch(error => { if (!cancelled) setLoadError(error instanceof Error?error.message:"Errore nel caricamento delle offerte."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  },[commodity,offerType]);

  async function loadMore() {
    if (loadingMore || offers.length >= totalCount) return;
    setLoadingMore(true); setLoadError(null);
    try {
      const params = new URLSearchParams({commodity,tipo_prezzo:offerType,offset:String(offers.length),limit:"30"});
      const response = await fetch("/api/energia/offerte?"+params.toString(),{cache:"no-store",signal:AbortSignal.timeout(12000)});
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Caricamento offerte non riuscito.");
      setOffers(current => [...current,...(data.offers as EnergyOfferData[])]); setTotalCount(Number(data.total)||0);
    } catch(error) { setLoadError(error instanceof Error?error.message:"Errore nel caricamento delle offerte."); }
    finally { setLoadingMore(false); }
  }

  useEffect(() => {
    const saved: Record<string,EnergyMonitor> = {};
    for (const offer of offers) {
      const token = window.localStorage.getItem(storageKey(offer));
      if (token) saved[storageKey(offer)] = { token, status: "attivo", events: [] };
    }
    if (Object.keys(saved).length) setMonitors(current => ({...saved,...current}));
  }, [offers]);

  useEffect(() => {
    if (!Object.keys(monitors).length) return;
    let cancelled = false;
    const poll = async () => {
      await Promise.all(Object.entries(monitors).map(async ([key, monitor]) => {
        if (monitor.status === "disattivato") return;
        try {
          const result = await energyRadarCall("events", { token: monitor.token });
          if (!cancelled) setMonitors((current) => ({ ...current, [key]: { ...current[key], status: result.stato, events: result.events ?? [] } }));
        } catch { /* Il prossimo controllo ritenta senza bloccare la pagina. */ }
      }));
    };
    void poll();
    const interval = window.setInterval(() => void poll(), 60000);
    return () => { cancelled = true; window.clearInterval(interval); };
  }, [Object.keys(monitors).join("|")]);

  async function createMonitor(offer: EnergyOfferData) {
    const key = storageKey(offer); setMonitorLoading(key); setMonitorError(null);
    try {
      const result = await energyRadarCall("create", { commodity: offer.commodity, codice_offerta: offer.codice_offerta, partita_iva_venditore: offer.partita_iva_venditore });
      window.localStorage.setItem(key, result.token);
      setMonitors((current) => ({ ...current, [key]: { token: result.token, status: "attivo", events: [] } }));
    } catch (error) { setMonitorError(error instanceof Error ? error.message : "Impossibile attivare il monitoraggio"); }
    finally { setMonitorLoading(null); }
  }

  async function changeMonitor(offer: EnergyOfferData, action: "pause" | "resume" | "delete") {
    const key = storageKey(offer), monitor = monitors[key]; if (!monitor) return;
    setMonitorLoading(key); setMonitorError(null);
    try {
      await energyRadarCall(action, { token: monitor.token });
      if (action === "delete") { window.localStorage.removeItem(key); setMonitors((current) => { const next = { ...current }; delete next[key]; return next; }); }
      else setMonitors((current) => ({ ...current, [key]: { ...current[key], status: action === "pause" ? "in_pausa" : "attivo" } }));
    } catch (error) { setMonitorError(error instanceof Error ? error.message : "Impossibile aggiornare il monitoraggio"); }
    finally { setMonitorLoading(null); }
  }

  return <section className="mt-5 space-y-5">
    <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">Confronto energia</p><h3 className="mt-1 text-lg font-extrabold">Stima la parte vendita in base ai tuoi consumi</h3></div><span className="text-xs font-bold text-blue-800">Dati ARERA · aggiornamento giornaliero</span></div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <label className="text-sm font-bold text-slate-800">Tipo offerta
          <select className="field mt-1" value={commodity} onChange={(e)=>setCommodity(e.target.value as typeof commodity)}><option value="all">Tutte</option><option value="E">Solo luce</option><option value="G">Solo gas</option><option value="D">Dual fuel</option></select>
        </label>
        <label className="text-sm font-bold text-slate-800">Tipo prezzo
          <select className="field mt-1" value={offerType} onChange={(e)=>setOfferType(e.target.value as typeof offerType)}><option value="all">Tutti</option><option value="01">Fisso</option><option value="02">Variabile</option><option value="03">Flat</option><option value="04">Misto</option></select>
        </label>
        <label className="text-sm font-bold text-slate-800">Consumo luce annuo (kWh)
          <input className="field mt-1" type="number" min="0" max="100000" value={kwh} onChange={(e)=>setKwh(e.target.value)} />
        </label>
        <label className="text-sm font-bold text-slate-800">Consumo gas annuo (Smc)
          <input className="field mt-1" type="number" min="0" max="100000" value={smc} onChange={(e)=>setSmc(e.target.value)} />
        </label>
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-600">La stima è disponibile solo per offerte fisse monorarie con componenti complete. Considera quota fissa e prezzo energia dichiarati dal venditore; esclude trasporto, oneri di sistema, imposte, IVA, sconti condizionati e costi una tantum. Non è la bolletta completa né la spesa annua ufficiale ARERA. Il Radar controlla le variazioni ogni giorno; gli eventi vengono aggiornati mentre questa pagina è aperta.</p>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-slate-600">{offers.length.toLocaleString("it-IT")} di {totalCount.toLocaleString("it-IT")} offerte caricate · le stime disponibili sono ordinate per costo tra quelle caricate</p><p className="text-xs text-slate-500">Fonte: Portale Offerte — CC-BY 4.0</p></div>
    <div className="grid gap-3 md:grid-cols-2">
      {visibleResults.map(({offer,estimate})=><article key={offer.commodity+"-"+offer.codice_offerta+"-"+offer.partita_iva_venditore} className="panel p-5">
        <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-500">{commodityLabel(offer.commodity)} · {typeLabel(offer.tipo_prezzo)}</p><h4 className="mt-1 font-extrabold text-slate-900">{offer.nome_offerta || "Offerta senza nome"}</h4></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">ARERA Open Data</span></div>
        {estimate && <div className="mt-4 rounded-xl bg-emerald-50 p-4"><p className="text-xs font-bold text-emerald-800">Parte vendita annua stimata</p><p className="mt-1 text-2xl font-black text-emerald-950">{euro(estimate.annualTotal)}</p><p className="mt-1 text-xs text-emerald-800">Quota fissa {euro(estimate.annualFixed)} + quota consumi {euro(estimate.variableCost)}</p></div>}
        {!estimate && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{offer.tipo_prezzo === "02" ? "Offerta variabile: servono indice e parametri storici per una stima attendibile." : "Stima non disponibile: offerta dual, multi-fascia, a scaglioni o con componenti non confrontabili col profilo semplificato."}</p>}
        <p className="mt-3 text-xs text-slate-500">Venditore P.IVA {offer.partita_iva_venditore} · Dati del {new Intl.DateTimeFormat("it-IT",{dateStyle:"medium"}).format(new Date(offer.data_fonte))}{offer.data_fine ? " · Scadenza " + new Intl.DateTimeFormat("it-IT",{dateStyle:"medium"}).format(new Date(offer.data_fine)) : ""}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">{!monitors[storageKey(offer)] ? <button type="button" disabled={monitorLoading === storageKey(offer)} onClick={() => void createMonitor(offer)} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-bold text-white disabled:opacity-50">{monitorLoading === storageKey(offer) ? "Attivazione..." : "Monitora variazioni"}</button> : <><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">{monitors[storageKey(offer)].status === "attivo" ? "Monitoraggio attivo" : "Monitoraggio in pausa"}</span><button type="button" disabled={monitorLoading === storageKey(offer)} onClick={() => void changeMonitor(offer, monitors[storageKey(offer)].status === "attivo" ? "pause" : "resume")} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold">{monitors[storageKey(offer)].status === "attivo" ? "Metti in pausa" : "Riprendi"}</button><button type="button" disabled={monitorLoading === storageKey(offer)} onClick={() => void changeMonitor(offer,"delete")} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600">Disattiva</button></> }<a className="text-sm font-bold text-blue-700 underline" href={offer.contatti?.pagina_offerta || offer.contatti?.sito || "https://www.ilportaleofferte.it/portaleOfferte/it/open-data.page"} target="_blank" rel="noreferrer">Verifica condizioni ↗</a></div>{monitors[storageKey(offer)]?.events?.[0] && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">Ultima variazione rilevata il {new Intl.DateTimeFormat("it-IT",{dateStyle:"medium"}).format(new Date(monitors[storageKey(offer)].events[0].data_fonte))}: sono cambiate le componenti o le condizioni dell’offerta. Verifica i dettagli dal venditore.</p>}
      </article>)}
    </div>
    {loading && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Caricamento offerte ARERA…</p>}
    {loadError && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{loadError}</p>}
    {offers.length < totalCount && !loading && <button type="button" onClick={() => void loadMore()} disabled={loadingMore} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800 disabled:opacity-50">{loadingMore?"Caricamento…":"Carica altre 30 offerte"}</button>}
    {monitorError && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{monitorError}</p>}
    <p className="text-xs leading-5 text-slate-500">I codici di monitoraggio restano salvati in questo browser. Le variazioni vengono mostrate qui quando la pagina è aperta; non sono ancora attivi avvisi email o push in background.</p>
  </section>;
}
