"use client";
import { useEffect, useState } from "react";
type City={id:number;name:string;province:string;region:string;lat:number;lon:number;label:string};
export default function CityPicker({value,onChange,onReset}:{value:string;onChange:(city:City)=>void;onReset:()=>void}){
 const [query,setQuery]=useState("");const [results,setResults]=useState<City[]>([]);const [selected,setSelected]=useState<City|null>(null);const [loading,setLoading]=useState(false);
 useEffect(()=>{if(query.trim().length<2){setResults([]);return;}const timer=setTimeout(async()=>{setLoading(true);try{const r=await fetch("/api/cities?q="+encodeURIComponent(query));const d=await r.json();setResults(d.results||[]);}catch{}finally{setLoading(false);}},450);return()=>clearTimeout(timer);},[query]);
 return <div className="city-picker"><div className="city-picker-current"><span>📍</span><div><small>LA TUA CITTÀ</small><b>{value}</b></div>{selected&&<button type="button" className="city-reset" onClick={()=>{setSelected(null);onReset();}}>Tutta Italia</button>}</div><label className="city-picker-search"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cerca qualsiasi comune italiano…" aria-label="Cerca comune italiano"/></label>{loading&&<small className="city-hint">Cerco tra i comuni italiani…</small>}{results.length>0&&<div className="city-results">{results.map(c=><button key={c.id} onClick={()=>{setSelected(c);onChange(c);setQuery("");setResults([]);}}><b>{c.name}</b><small>{[c.province,c.region].filter(Boolean).join(" · ")}</small></button>)}</div>}</div>;
}
