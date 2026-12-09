import type {Metadata} from "next";
import SearchPrestazioni from "@/components/SearchPrestazioni";
import {distanzaHaversineKm} from "@/lib/geo/haversine";
const base=process.env.NEXT_PUBLIC_SUPABASE_URL,anon=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const slug=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
async function load(params:{prestazione?:string;comune?:string;ordine?:string}){
 if(!base||!anon||!params.prestazione)return {rows:[],origine:null as any,hasData:false,nome:""};
 const h={apikey:anon,authorization:"Bearer "+anon};
 const p=await fetch(base+"/rest/v1/prestazioni?slug=eq."+encodeURIComponent(params.prestazione)+"&select=id,nome,slug",{headers:h,cache:"no-store"});
 if(!p.ok)return {rows:[],origine:null,hasData:false,nome:""};const ps=await p.json();if(!ps[0])return {rows:[],origine:null,hasData:false};
 const r=await fetch(base+"/rest/v1/prezzi_privati?prestazione_id=eq."+ps[0].id+"&verificato=eq.true&approvato=eq.true&fonte=eq.struttura&select=prezzo_euro,data_rilevazione,fonte_url,strutture(nome,comune,regione,lat,lng,sponsor)&order=prezzo_euro.asc",{headers:h,cache:"no-store"});
 if(!r.ok)return {rows:[],origine:null,hasData:false};let rows=await r.json();
 if(params.comune)rows=rows.filter((x:any)=>slug(x.strutture?.comune||"")===slug(params.comune!));
 let origine=null;
 if(params.comune){const c=await fetch(base+"/rest/v1/comuni_coordinate?slug=eq."+slug(params.comune)+"&select=lat,lng,nome",{headers:h,cache:"no-store"});if(c.ok)origine=(await c.json())[0]||null;}
 rows=rows.map((x:any)=>({...x,distanzaKm:origine?distanzaHaversineKm(origine,{lat:x.strutture?.lat,lng:x.strutture?.lng}):null}));
 if(params.ordine==="vicino"&&origine)rows.sort((a:any,b:any)=>(a.distanzaKm??Infinity)-(b.distanzaKm??Infinity));
 else rows.sort((a:any,b:any)=>Number(a.prezzo_euro)-Number(b.prezzo_euro));
 return {rows,origine,hasData:rows.length>0,nome:ps[0].nome};
}
export async function generateMetadata({searchParams}:{searchParams:Promise<{prestazione?:string;comune?:string;ordine?:string}>}):Promise<Metadata>{const d=await load(await searchParams);return {title:"Prezzi e strutture sanitarie — Radar Italia",description:"Confronta prezzi pubblici verificati di strutture sanitarie.",robots:{index:false,follow:true}};}
export default async function PrezziPage({searchParams}:{searchParams:Promise<{prestazione?:string;comune?:string;ordine?:string}>}){
 const params=await searchParams,d=await load(params);
 return <main className="wrap py-10 md:py-14"><p className="eyebrow">Sanità · Prezzi privati e ALPI</p><h1 className="mt-3 text-3xl font-black">Prezzi e strutture sanitarie</h1><p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">Sono pubblicati solo prezzi verificati e approvati. Nessun dato mancante viene sostituito con una stima.</p><div className="mt-7"><SearchPrestazioni comune={params.comune||"Torino"}/></div>{params.prestazione&&<section className="mt-7"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-extrabold">{d.nome||"Risultati verificati"}{params.comune?" · "+params.comune:""}</h2><div className="flex gap-2"><a className="min-h-11 rounded-lg border px-3 py-2 text-sm font-bold" href={"?prestazione="+encodeURIComponent(params.prestazione)+"&comune="+encodeURIComponent(params.comune||"")+"&ordine=prezzo"}>Prezzo crescente</a><a className="min-h-11 rounded-lg border px-3 py-2 text-sm font-bold" href={"?prestazione="+encodeURIComponent(params.prestazione)+"&comune="+encodeURIComponent(params.comune||"")+"&ordine=vicino"}>Più vicino</a></div></div>{params.ordine==="vicino"&&!d.origine&&<p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">Coordinate del Comune non ancora disponibili: ordinamento per distanza non applicabile.</p>}{d.rows.length?<div className="mt-4 space-y-3">{d.rows.map((x:any,i:number)=><article key={i} className="panel flex flex-wrap items-center justify-between gap-4 p-5"><div><h3 className="font-extrabold">{x.strutture?.nome||"Struttura"}</h3><p className="mt-1 text-sm text-slate-600">{x.strutture?.comune} · {x.strutture?.regione}</p>{x.distanzaKm!=null&&<p className="mt-1 text-sm text-teal-800">{x.distanzaKm.toFixed(1)} km</p>}{x.strutture?.sponsor&&<span className="mt-2 inline-flex rounded-full bg-slate-100 px-2 py-1 text-xs font-bold">Sponsor</span>}<p className="mt-2 text-xs text-slate-500">Verificato · {x.data_rilevazione}</p>{x.fonte_url&&<a href={x.fonte_url} className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-blue-700 underline" target="_blank" rel="noreferrer">Apri listino ufficiale →</a>}</div><p className="text-2xl font-black">{Number(x.prezzo_euro).toLocaleString("it-IT",{style:"currency",currency:"EUR"})}</p></article>)}</div>:<p className="mt-4 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">Prezzo non ancora rilevato in questo Comune.</p>}</section>}</main>
}
