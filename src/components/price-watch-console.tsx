"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

type Offer = { id:string; merchant_name:string; offer_title:string; condition:string; price_minor:number; shipping_minor:number; shipping_known:boolean; list_price_minor:number|null; currency:string; availability:string; product_url:string; affiliate_url:string|null; observed_at:string };
type HistoryPoint = { id:number; offer_id:string; observed_at:string; price_minor:number; shipping_minor:number; shipping_known:boolean; list_price_minor:number|null; currency:string; condition:string; offer?:{merchant_name:string}|{merchant_name:string}[]|null };
type Event = { id:string; title:string; message:string; created_at:string; payload:Record<string,unknown> };
type ProductData = { monitor:{id:string;status:string;query:Record<string,unknown>}; product:{id:string;title:string;brand:string|null;model:string|null;category:string}|null; offers:Offer[]; history:HistoryPoint[]; events:Event[] };

const BASE=process.env.NEXT_PUBLIC_SUPABASE_URL||process.env.NEXT_PUBLIC_OPERATOR_SUPABASE_URL||"";
const KEY=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||process.env.NEXT_PUBLIC_OPERATOR_SUPABASE_PUBLISHABLE_KEY||"";
const API=BASE?BASE+"/functions/v1/portale-engine-api":"";
const STORE_KEY="portale-price-watch-token-v1";
const money=(minor:number)=>new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(minor/100);
const date=(value:string)=>new Date(value).toLocaleString("it-IT",{dateStyle:"short",timeStyle:"short"});

async function request(payload:Record<string,unknown>){
 if(!API||!KEY)throw new Error("Il servizio non è configurato in questo ambiente.");
 const response=await fetch(API,{method:"POST",headers:{"Content-Type":"application/json",apikey:KEY,Authorization:"Bearer "+KEY},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
 const body=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(body.error||"Richiesta non riuscita.");
 return body;
}

function PriceChart({points}:{points:HistoryPoint[]}){
 const data=useMemo(()=>points.slice(-80),[points]);
 if(data.length<2)return <div className="rounded-xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">Lo storico si formerà con le prime rilevazioni e i successivi cambi di prezzo. Non mostriamo una linea inventata.</div>;
 const values=data.map(x=>x.price_minor+(x.shipping_known?x.shipping_minor:0));
 const min=Math.min(...values),max=Math.max(...values),span=Math.max(1,max-min);
 const coords=values.map((v,i)=>({x:12+i*576/Math.max(1,values.length-1),y:168-(v-min)/span*140}));
 const path=coords.map((p,i)=>(i?"L":"M")+p.x.toFixed(1)+" "+p.y.toFixed(1)).join(" ");
 return <div className="rounded-xl border border-slate-200 bg-white p-3">
  <div className="mb-2 flex justify-between text-xs text-slate-500"><span>{money(min)}</span><span>{money(max)}</span></div>
  <svg viewBox="0 0 600 190" role="img" aria-label="Grafico dello storico prezzi" className="h-48 w-full">
   {[28,98,168].map(y=><line key={y} x1="12" x2="588" y1={y} y2={y} stroke="#e2e8f0" strokeDasharray="4 4"/>)}
   <path d={path} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
   {coords.map((p,i)=><circle key={data[i].id} cx={p.x} cy={p.y} r="3" fill="#1d4ed8"/>)}
  </svg>
  <div className="mt-1 flex justify-between text-xs text-slate-500"><span>{date(data[0].observed_at)}</span><span>{date(data[data.length-1].observed_at)}</span></div>
  <p className="mt-2 text-xs text-slate-500">Prezzo dell'articolo; la spedizione è inclusa solo quando nota. Storico osservato da Portale Italia, non minimo storico assoluto.</p>
 </div>;
}

export default function PriceWatchConsole(){
 const [product,setProduct]=useState("");const [brand,setBrand]=useState("");const [model,setModel]=useState("");const [gtin,setGtin]=useState("");const [mpn,setMpn]=useState("");const [category,setCategory]=useState("computers");const [target,setTarget]=useState("");const [drop,setDrop]=useState("5");
 const [token,setToken]=useState("");const [recovery,setRecovery]=useState("");const [data,setData]=useState<ProductData|null>(null);
 const [loading,setLoading]=useState(false);const [error,setError]=useState("");const [notice,setNotice]=useState("");
 const refresh=useCallback(async(current:string)=>{const result=await request({action:"product_data",access_token:current});setData(result as ProductData);},[]);
 useEffect(()=>{const saved=window.localStorage.getItem(STORE_KEY);if(saved){setToken(saved);refresh(saved).catch(()=>{window.localStorage.removeItem(STORE_KEY);setToken("");});}},[refresh]);
 useEffect(()=>{if(!token)return;const id=window.setInterval(()=>refresh(token).catch(()=>undefined),60000);return()=>window.clearInterval(id);},[token,refresh]);
 async function create(e:FormEvent){e.preventDefault();setLoading(true);setError("");setNotice("");
  try{const result=await request({action:"create",monitor_type:"price",interval_minutes:360,query:{product,brand,model,gtin,mpn,category,target_price:Number(target),minimum_drop_percent:drop?Number(drop):null,condition_scope:"new"}});
   const next=String(result.access_token||"");if(!next)throw new Error("Il monitoraggio è stato creato ma il codice non è stato restituito.");
   window.localStorage.setItem(STORE_KEY,next);setToken(next);setNotice("Monitoraggio salvato. Il controllo automatico inizierà quando sarà collegata una fonte gratuita autorizzata.");await refresh(next);
  }catch(err){setError(err instanceof Error?err.message:"Non è stato possibile creare il monitoraggio.");}finally{setLoading(false);}
 }
 async function restore(){setLoading(true);setError("");try{const candidate=recovery.trim();await refresh(candidate);setToken(candidate);window.localStorage.setItem(STORE_KEY,candidate);setRecovery("");}catch(err){setError(err instanceof Error?err.message:"Codice non valido.");}finally{setLoading(false);}}
 async function remove(){if(!token)return;setLoading(true);try{await request({action:"delete",access_token:token});window.localStorage.removeItem(STORE_KEY);setToken("");setData(null);setNotice("Monitoraggio eliminato.");}catch(err){setError(err instanceof Error?err.message:"Operazione non riuscita.");}finally{setLoading(false);}}
 return <div className="space-y-6">
  {!token?<><form onSubmit={create} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-7 space-y-5">
   <div><p className="text-xs font-extrabold uppercase tracking-wider text-blue-700">Monitoraggio prodotti</p><h2 className="mt-2 text-2xl font-black text-slate-950">Segui il prezzo di un prodotto</h2><p className="mt-2 text-sm leading-6 text-slate-600">PC, componenti, smartphone, TV, elettrodomestici, mobili e divani. Inserisci un codice preciso per evitare confronti tra varianti diverse.</p></div>
   <div className="grid gap-4 sm:grid-cols-2">
    <label className="text-sm font-bold text-slate-700 sm:col-span-2">Nome prodotto<input className="field mt-2" required minLength={2} maxLength={80} value={product} onChange={e=>setProduct(e.target.value)} placeholder="Es. Lenovo ThinkPad E14 Gen 6"/></label>
    <label className="text-sm font-bold text-slate-700">Marca<input className="field mt-2" maxLength={80} value={brand} onChange={e=>setBrand(e.target.value)} placeholder="Lenovo"/></label>
    <label className="text-sm font-bold text-slate-700">Modello<input className="field mt-2" maxLength={100} value={model} onChange={e=>setModel(e.target.value)} placeholder="ThinkPad E14 Gen 6"/></label>
    <label className="text-sm font-bold text-slate-700">EAN / GTIN<input className="field mt-2" inputMode="numeric" maxLength={14} value={gtin} onChange={e=>setGtin(e.target.value.replace(/\D/g,""))} placeholder="Codice a barre"/></label>
    <label className="text-sm font-bold text-slate-700">MPN<input className="field mt-2" maxLength={80} value={mpn} onChange={e=>setMpn(e.target.value)} placeholder="Codice produttore"/></label>
    <label className="text-sm font-bold text-slate-700">Categoria<select className="field mt-2" value={category} onChange={e=>setCategory(e.target.value)}>{[["computers","PC e informatica"],["components","Componenti PC"],["phones","Smartphone"],["tv_audio","TV e audio"],["home_appliances","Elettrodomestici"],["furniture","Arredamento"],["sofas","Divani"],["home","Casa"],["other","Altro"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
    <label className="text-sm font-bold text-slate-700">Prezzo obiettivo (€)<input className="field mt-2" required type="number" min="0.01" max="1000000" step="0.01" value={target} onChange={e=>setTarget(e.target.value)} placeholder="Es. 699"/></label>
    <label className="text-sm font-bold text-slate-700 sm:col-span-2">Avvisami anche per un ribasso minimo<select className="field mt-2" value={drop} onChange={e=>setDrop(e.target.value)}><option value="5">5% o più</option><option value="10">10% o più</option><option value="15">15% o più</option><option value="20">20% o più</option></select></label>
   </div>
   <p className="rounded-xl bg-blue-50 p-4 text-sm leading-6 text-blue-950"><strong>Gratis, senza abbonamenti.</strong> Keepa e Kelkoo sono esclusi. La raccolta automatica partirà solo dopo l’attivazione di una fonte gratuita autorizzata: l’accesso eBay in produzione richiede approvazione; Awin e TradeTracker richiedono l’approvazione ai singoli programmi commerciali.</p>
   <button className="primary w-full sm:w-auto" disabled={loading}>{loading?"Attivazione…":"Salva monitoraggio"}</button>
  </form>
  <div className="rounded-2xl border border-slate-200 bg-white p-5"><h3 className="font-extrabold text-slate-900">Recupera un monitoraggio</h3><input className="field mt-3 font-mono text-xs" value={recovery} onChange={e=>setRecovery(e.target.value)} placeholder="Incolla il codice di recupero"/><button type="button" onClick={restore} disabled={loading||recovery.trim().length!==64} className="mt-3 rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-700">Recupera</button></div></>:<section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 md:p-7">
   <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-extrabold uppercase tracking-wider text-blue-700">Monitoraggio attivo</p><h2 className="mt-1 text-2xl font-black text-slate-950">{data?.product?.title||String(data?.monitor?.query?.product||"Prodotto")}</h2><p className="mt-1 text-sm text-slate-600">{data?.product?.brand||""} {data?.product?.model||""}</p></div><button onClick={remove} disabled={loading} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700">Elimina</button></div>
   <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><strong>Fonti gratuite non ancora collegate.</strong> Il monitoraggio è salvato, ma non può raccogliere prezzi finché non viene approvato e configurato almeno un feed/API gratuito. Non mostreremo prezzi inventati o risultati di prova.</div><div><h3 className="mb-3 font-extrabold text-slate-900">Storico prezzi rilevati</h3><PriceChart points={data?.history||[]}/></div>
   <div><div className="flex items-center justify-between"><h3 className="font-extrabold text-slate-900">Offerte attuali</h3><span className="text-xs text-slate-500">{data?.offers?.length||0} offerte</span></div>
    {data?.offers?.length?<div className="mt-3 divide-y divide-slate-100">{data.offers.map(o=><div key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><strong className="text-sm text-slate-900">{o.merchant_name}</strong><p className="text-xs text-slate-500">{o.condition==="refurbished"?"Ricondizionato":o.condition==="used"?"Usato":"Nuovo"} · {o.shipping_known?"spedizione nota":"spedizione da verificare"}</p><a className="text-xs font-bold text-blue-700 underline" href={o.affiliate_url||o.product_url} target="_blank" rel="noopener noreferrer">Vai al negozio</a></div><strong className="text-lg font-black text-slate-950">{money(o.price_minor)}</strong></div>)}</div>:<p className="mt-3 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">Nessuna offerta verificata al momento. Il monitoraggio è salvato, ma le fonti gratuite disponibili non hanno ancora restituito offerte per questo prodotto.</p>}
   </div>
   <div><h3 className="font-extrabold text-slate-900">Avvisi di ribasso</h3>{data?.events?.length?<ul className="mt-3 space-y-2">{data.events.map(ev=><li key={ev.id} className="rounded-xl bg-blue-50 p-3"><strong className="text-sm text-slate-900">{ev.title}</strong><p className="mt-1 text-sm text-slate-700">{ev.message}</p><time className="text-xs text-slate-500">{date(ev.created_at)}</time></li>)}</ul>:<p className="mt-2 text-sm text-slate-600">Nessun ribasso rilevato per ora.</p>}</div>
  </section>}
  {error&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
  {notice&&<p role="status" className="rounded-xl bg-blue-50 p-4 text-sm text-blue-900">{notice}</p>}
 </div>;
}
