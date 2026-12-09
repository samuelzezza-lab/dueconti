"use client";
import {useEffect,useMemo,useState} from "react";
import {CATALOGO_PRESTAZIONI} from "@/config/catalogo-prestazioni";
import {TERRITORI_SANITARI} from "@/config/territori-sanitari";
import {TOP100_COMUNI} from "@/config/top100-comuni";
type Props={regione?:string;comune?:string;initialQuery?:string;showTitle?:boolean};
const EXTRA_ALIASES:Record<string,string[]>={"rmn-encefalo-colonna":["rmn","risonanza"],"tac-torace-addome":["tac","tc"],"cardiologia-prima-visita-ecg":["ecg","elettrocardiogramma"],"gastroenterologia-gastroscopia":["egds"],"ecografia-addome-completo":["eco addome"],"psichiatria-prima-visita":["psichiatra"]};
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
export default function SearchPrestazioni({regione="Piemonte",comune="Torino",initialQuery="",showTitle=true}:Props){
 const [query,setQuery]=useState(initialQuery);
 const [selectedRegione,setSelectedRegione]=useState(regione);
 const [selectedComune,setSelectedComune]=useState(comune);
 useEffect(()=>{setQuery(initialQuery);setSelectedRegione(regione);setSelectedComune(comune);},[initialQuery,regione,comune]);
 const results=useMemo(()=>{const q=norm(query);if(!q)return [];return CATALOGO_PRESTAZIONI.map(p=>({p,score:[p.slug,p.nome,...p.alias,...(EXTRA_ALIASES[p.slug]||[]),p.branca,p.codiceNomenclatore||""].some(x=>norm(x)===q)?0:[p.nome,...p.alias,...(EXTRA_ALIASES[p.slug]||[]),p.branca].some(x=>norm(x).startsWith(q))?1:[p.nome,...p.alias,...(EXTRA_ALIASES[p.slug]||[]),p.branca].some(x=>norm(x).includes(q))?2:9})).filter(x=>x.score<9).sort((a,b)=>a.score-b.score||a.p.nome.localeCompare(b.p.nome,"it")).slice(0,8).map(x=>x.p)},[query]);
 return <section className="panel p-5 sm:p-6" aria-label="Ricerca prestazioni sanitarie">
 {showTitle&&<><p className="eyebrow">Ricerca intelligente</p><h2 className="mt-2 text-xl font-extrabold">Trova una visita o un esame</h2></>}
 <label htmlFor="ricerca-prestazioni" className="mt-4 block text-sm font-bold">Nome, sigla o sinonimo</label>
 <input id="ricerca-prestazioni" className="field mt-2" type="search" autoComplete="off" placeholder="Es. RMN, TAC, ECG, gastroscopia, eco addome…" value={query} onChange={e=>setQuery(e.target.value)}/>
 <div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="block text-xs font-bold text-slate-600">Regione / Provincia autonoma<select className="field mt-1" value={selectedRegione} onChange={e=>setSelectedRegione(e.target.value)}>{TERRITORI_SANITARI.map(x=><option key={x.codice} value={x.nome}>{x.nome}</option>)}</select></label><label className="block text-xs font-bold text-slate-600">Comune<select className="field mt-1" value={selectedComune} onChange={e=>setSelectedComune(e.target.value)}>{TOP100_COMUNI.map(x=><option key={x.nome} value={x.nome}>{x.nome}</option>)}</select></label></div>
 {query&&<div className="mt-3 space-y-3" aria-live="polite">{results.length?results.map(p=><article key={p.slug} className="rounded-xl border border-slate-200 p-4"><h3 className="font-bold">{p.nome}</h3><p className="mt-1 text-xs text-slate-500">{p.branca}{p.codiceNomenclatore?" · Codice "+p.codiceNomenclatore:" · Codice in verifica"}</p><div className="mt-3 flex flex-wrap gap-2"><a className="min-h-11 rounded-lg bg-blue-50 px-3 py-2 text-sm font-bold text-blue-800" href={"/confronto?prestazione="+encodeURIComponent(p.slug)+"&regione="+encodeURIComponent(selectedRegione)+"&comune="+encodeURIComponent(selectedComune)}>Confronta pubblico e privato →</a><a className="min-h-11 rounded-lg bg-teal-50 px-3 py-2 text-sm font-bold text-teal-800" href={"/attese?prestazione="+encodeURIComponent(p.slug)+"&regione="+encodeURIComponent(selectedRegione)}>Vedi tempi di attesa →</a><a className="min-h-11 rounded-lg bg-blue-50 px-3 py-2 text-sm font-bold text-blue-800" href={"/prezzi?prestazione="+encodeURIComponent(p.slug)+"&comune="+encodeURIComponent(selectedComune)}>Vedi prezzi e strutture →</a><a className="min-h-11 rounded-lg bg-teal-50 px-3 py-2 text-sm font-bold text-teal-800" href={"/ticket?prestazione="+encodeURIComponent(p.slug)+"&regione="+encodeURIComponent(selectedRegione)}>Calcola stima ticket →</a></div></article>):<p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Nessuna prestazione trovata. Prova con il nome comune o la sigla.</p>}</div>}
 </section>
}
