"use client";
import {useMemo,useState} from "react";
import {CATALOGO_PRESTAZIONI} from "@/config/catalogo-prestazioni";
type Props={regione?:string;comune?:string;showTitle?:boolean};
const norm=(s:string)=>s.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\\s+/g," ").trim();
export default function SearchPrestazioni({regione="Piemonte",comune="Torino",showTitle=true}:Props){
 const [query,setQuery]=useState("");
 const results=useMemo(()=>{const q=norm(query);if(!q)return [];return CATALOGO_PRESTAZIONI.map(p=>({p,score:[p.nome,...p.alias,p.branca,p.codiceNomenclatore||""].some(x=>norm(x)===q)?0:[p.nome,...p.alias,p.branca].some(x=>norm(x).startsWith(q))?1:[p.nome,...p.alias,p.branca].some(x=>norm(x).includes(q))?2:9})).filter(x=>x.score<9).sort((a,b)=>a.score-b.score||a.p.nome.localeCompare(b.p.nome,"it")).slice(0,8).map(x=>x.p)},[query]);
 return <section className="panel p-5 sm:p-6" aria-label="Ricerca prestazioni sanitarie">
 {showTitle&&<><p className="eyebrow">Ricerca intelligente</p><h2 className="mt-2 text-xl font-extrabold">Trova una visita o un esame</h2></>}
 <label htmlFor="ricerca-prestazioni" className="mt-4 block text-sm font-bold">Nome, sigla o sinonimo</label>
 <input id="ricerca-prestazioni" className="field mt-2" type="search" autoComplete="off" placeholder="Es. RMN, TAC, ECG, gastroscopia, eco addome…" value={query} onChange={e=>setQuery(e.target.value)}/>
 {query&&<div className="mt-3 space-y-3" aria-live="polite">{results.length?results.map(p=><article key={p.slug} className="rounded-xl border border-slate-200 p-4"><h3 className="font-bold">{p.nome}</h3><p className="mt-1 text-xs text-slate-500">{p.branca}{p.codiceNomenclatore?" · Codice "+p.codiceNomenclatore:" · Codice in verifica"}</p><div className="mt-3 flex flex-wrap gap-2"><a className="min-h-11 rounded-lg bg-blue-50 px-3 py-2 text-sm font-bold text-blue-800" href={"/confronto?prestazione="+encodeURIComponent(p.slug)+"&regione="+encodeURIComponent(regione)}>Confronta pubblico e privato →</a><a className="min-h-11 rounded-lg bg-teal-50 px-3 py-2 text-sm font-bold text-teal-800" href={"/attese?prestazione="+encodeURIComponent(p.slug)+"&regione="+encodeURIComponent(regione)}>Vedi tempi di attesa →</a><a className="min-h-11 rounded-lg bg-blue-50 px-3 py-2 text-sm font-bold text-blue-800" href={"/prezzi?prestazione="+encodeURIComponent(p.slug)+"&comune="+encodeURIComponent(comune)}>Vedi prezzi e strutture →</a><a className="min-h-11 rounded-lg bg-teal-50 px-3 py-2 text-sm font-bold text-teal-800" href={"/ticket?prestazione="+encodeURIComponent(p.slug)+"&regione="+encodeURIComponent(regione)}>Calcola stima ticket →</a></div></article>):<p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Nessuna prestazione trovata. Prova con il nome comune o la sigla.</p>}</div>}
 </section>
}
