"use client";

import { useMemo, useState } from "react";
import { estimateFixedSellerCost, type EnergyOfferData } from "@/lib/energy-offers";

const euro = (value: number) => new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
const typeLabel = (code: string | null) => ({ "01": "Prezzo fisso", "02": "Prezzo variabile", "03": "Flat", "04": "Mista" } as Record<string,string>)[code ?? ""] ?? "Condizioni non specificate";
const commodityLabel = (code: string) => code === "E" ? "Luce" : code === "G" ? "Gas" : "Luce + gas";

export default function EnergyOfferComparator({ offers }: { offers: EnergyOfferData[] }) {
  const [commodity, setCommodity] = useState<"E" | "G" | "D" | "all">("all");
  const [offerType, setOfferType] = useState<"all" | "01" | "02" | "03" | "04">("all");
  const [kwh, setKwh] = useState("2700");
  const [smc, setSmc] = useState("1400");
  const kwhValue = Number(kwh), smcValue = Number(smc);
  const validKwh = Number.isFinite(kwhValue) && kwhValue >= 0 && kwhValue <= 100000;
  const validSmc = Number.isFinite(smcValue) && smcValue >= 0 && smcValue <= 100000;
  const results = useMemo(() => offers.filter((offer) => (commodity === "all" || offer.commodity === commodity) && (offerType === "all" || offer.tipo_prezzo === offerType))
    .map((offer) => ({ offer, estimate: validKwh && validSmc ? estimateFixedSellerCost(offer, kwhValue, smcValue) : null }))
    .sort((a,b) => a.estimate && b.estimate ? a.estimate.annualTotal-b.estimate.annualTotal : a.estimate ? -1 : b.estimate ? 1 : (a.offer.nome_offerta ?? "").localeCompare(b.offer.nome_offerta ?? "", "it")),
  [offers,commodity,offerType,kwhValue,smcValue,validKwh,validSmc]);

  const visibleResults = results.slice(0,30);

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
      <p className="mt-3 text-xs leading-5 text-slate-600">La stima è disponibile solo per offerte fisse monorarie con componenti complete. Considera quota fissa e prezzo energia dichiarati dal venditore; esclude trasporto, oneri di sistema, imposte, IVA, sconti condizionati e costi una tantum. Non è la bolletta completa né la spesa annua ufficiale ARERA.</p>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-slate-600">{results.length} offerte caricate · mostro le prime {visibleResults.length}; le stime disponibili sono ordinate dal costo minore</p><p className="text-xs text-slate-500">Fonte: Portale Offerte — CC-BY 4.0</p></div>
    <div className="grid gap-3 md:grid-cols-2">
      {visibleResults.map(({offer,estimate})=><article key={offer.commodity+"-"+offer.codice_offerta+"-"+offer.partita_iva_venditore} className="panel p-5">
        <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-500">{commodityLabel(offer.commodity)} · {typeLabel(offer.tipo_prezzo)}</p><h4 className="mt-1 font-extrabold text-slate-900">{offer.nome_offerta || "Offerta senza nome"}</h4></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800">ARERA Open Data</span></div>
        {estimate && <div className="mt-4 rounded-xl bg-emerald-50 p-4"><p className="text-xs font-bold text-emerald-800">Parte vendita annua stimata</p><p className="mt-1 text-2xl font-black text-emerald-950">{euro(estimate.annualTotal)}</p><p className="mt-1 text-xs text-emerald-800">Quota fissa {euro(estimate.annualFixed)} + quota consumi {euro(estimate.variableCost)}</p></div>}
        {!estimate && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-600">{offer.tipo_prezzo === "02" ? "Offerta variabile: servono indice e parametri storici per una stima attendibile." : "Stima non disponibile: offerta dual, multi-fascia, a scaglioni o con componenti non confrontabili col profilo semplificato."}</p>}
        <p className="mt-3 text-xs text-slate-500">Venditore P.IVA {offer.partita_iva_venditore} · Dati del {new Intl.DateTimeFormat("it-IT",{dateStyle:"medium"}).format(new Date(offer.data_fonte))}{offer.data_fine ? " · Scadenza " + new Intl.DateTimeFormat("it-IT",{dateStyle:"medium"}).format(new Date(offer.data_fine)) : ""}</p>
        <a className="mt-3 inline-flex text-sm font-bold text-blue-700 underline" href={offer.contatti?.pagina_offerta || offer.contatti?.sito || "https://www.ilportaleofferte.it/portaleOfferte/it/open-data.page"} target="_blank" rel="noreferrer">Verifica condizioni dal venditore ↗</a>
      </article>)}
    </div>
  </section>;
}
