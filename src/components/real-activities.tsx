"use client";
import {useEffect,useMemo,useState} from "react";
const SB_URL=process.env.NEXT_PUBLIC_SUPABASE_URL||"https://cetoufgylarhsvjbmbxb.supabase.co";
const SB_KEY=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||"sb_publishable_ZB8wJti6f9vNVNjd_j4YHg_mXt6fypP";
type EventItem={id:string;city:string;title:string;summary:string|null;category:string;venue:string|null;address:string|null;starts_at:string;price_text:string|null;source_name:string;source_url:string;image_url?:string|null};
export default function RealActivities({city}:{city:string;lat?:number|null;lon?:number|null}){
 const [events,setEvents]=useState<EventItem[]>([]);const [category,setCategory]=useState("Tutte");const [query,setQuery]=useState("");const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 useEffect(()=>{let alive=true;const load=async()=>{setLoading(true);setError("");try{
  const params=new URLSearchParams({select:"id,city,title,summary,category,venue,address,starts_at,price_text,source_name,source_url,image_url",status:"eq.published",starts_at:"gte."+new Date(Date.now()-86400000).toISOString(),order:"starts_at.asc",limit:"100"});
  if(city!=="Italia")params.set("city","eq."+city);
  const r=await fetch(SB_URL+"/rest/v1/fuorisede_city_events?"+params.toString(),{headers:{apikey:SB_KEY,Authorization:"Bearer "+SB_KEY},signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw new Error("Non riesco a caricare gli eventi in questo momento.");
  const data=await r.json() as EventItem[];if(alive)setEvents(data);
 }catch(e){if(alive)setError(e instanceof Error?e.message:"Errore nel caricamento.");}finally{if(alive)setLoading(false);}};
 void load();const timer=window.setInterval(()=>void load(),5*60*1000);return()=>{alive=false;window.clearInterval(timer);};},[city]);
 const categories=useMemo(()=>["Tutte","Musica","Festival","Cultura","Sport","Università","Food","Nightlife"],[]);
 const shown=events.filter(e=>(category==="Tutte"||e.category===category)&&(!query||[e.title,e.summary,e.city,e.venue].filter(Boolean).join(" ").toLowerCase().includes(query.toLowerCase())));
 return <section className="main-feed real-section activity-events"><div className="eyebrow-social">ATTIVITÀ · EVENTI IN PROGRAMMA</div><h1>La città si muove. <em>Tu scegli cosa fare.</em></h1><p className="real-intro">Eventi con data, luogo e collegamento alla fonte. Il sistema aggiorna il catalogo periodicamente e rimuove gli appuntamenti passati.</p>
 <div className="activity-event-toolbar"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cerca concerti, mostre, festival…" aria-label="Cerca eventi"/><span>📍 {city==="Italia"?"100 città italiane":city}</span></div>
 <div className="activity-categories">{categories.map(c=><button key={c} className={category===c?"active":""} onClick={()=>setCategory(c)}>{c}</button>)}</div>
 {loading&&<div className="real-status">Carico gli eventi in programma…</div>}
 {error&&<div className="activity-empty"><b>Eventi non disponibili</b><p>{error}</p></div>}
 {!loading&&!error&&!shown.length&&<div className="activity-empty"><b>Stiamo attivando il calendario eventi</b><p>Il motore di ricerca periodica è predisposto per 100 città italiane. Pubblicherà soltanto eventi con data e collegamento alla fonte. In questo momento non ci sono ancora eventi verificati per {city==="Italia"?"le città selezionate":city}; non mostriamo luoghi generici o appuntamenti inventati.</p><small>Fonti e copertura verranno indicate su ogni evento.</small></div>}
 <div className="activity-event-grid">{shown.map(e=><article className="activity-event-card" key={e.id}>{e.image_url&&<img src={e.image_url} alt="" loading="lazy"/>}<div className="activity-event-content"><div className="activity-card-top"><span>{e.category}</span><b>{new Date(e.starts_at).toLocaleDateString("it-IT",{day:"numeric",month:"short",year:"numeric"})}</b></div><h3>{e.title}</h3><div className="activity-event-place">📍 {e.city}{e.venue?" · "+e.venue:""}{e.address?" · "+e.address:""}</div>{e.summary&&<p>{e.summary}</p>}<div className="activity-event-bottom"><span>{e.price_text||"Prezzo da verificare"}</span><a href={e.source_url} target="_blank" rel="noopener noreferrer">Fonte: {e.source_name} ↗</a></div></div></article>)}</div>
 <p className="activity-event-footnote">Le informazioni e la disponibilità possono cambiare: controlla sempre la pagina dell'organizzatore prima di acquistare o partire.</p>
 </section>;
}
