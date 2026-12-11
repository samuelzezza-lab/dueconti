import {formatDateIT} from "@/lib/watchers/presentation";
type Snapshot={id:string;target_table:string;entity_key:string;periodo_riferimento:string;affidabilita:string;fonte_url:string;validita_da:string};
async function latest():Promise<Snapshot[]>{
 const base=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!base||!key)return [];
 try{const r=await fetch(base+"/rest/v1/watcher_latest?select=id,target_table,entity_key,periodo_riferimento,affidabilita,fonte_url,validita_da&order=validita_da.desc&limit=5",{headers:{apikey:key,authorization:"Bearer "+key},cache:"no-store",signal:AbortSignal.timeout(8000)});if(!r.ok)return [];return await r.json();}catch{return [];}
}
export default async function LatestUpdates(){
 const rows=await latest();
 return <section className="wrap pb-16" aria-labelledby="latest-updates-title">
  <p className="eyebrow">Trasparenza e aggiornamenti</p><h2 id="latest-updates-title" className="mt-3 text-3xl font-extrabold tracking-tight">Ultimi aggiornamenti</h2>
  {rows.length===0?<div className="panel mt-6 p-6"><p className="font-bold">Nessun aggiornamento ufficiale importato al momento.</p><p className="muted mt-2">I connettori vengono attivati solo dopo la verifica del dataset diretto, della licenza e della fonte. I dati demo non vengono mostrati come aggiornamenti reali.</p></div>:
   <div className="mt-6 grid gap-3 md:grid-cols-2">{rows.map(row=><article key={row.id} className="panel p-5"><div className="flex flex-wrap items-center justify-between gap-2"><span className="text-xs font-bold uppercase text-slate-500">{row.target_table.replaceAll("_"," ")}</span><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">{row.affidabilita}</span></div><h3 className="mt-3 font-extrabold">{row.entity_key}</h3><p className="muted mt-1">Periodo: {row.periodo_riferimento} · Rilevato: {formatDateIT(row.validita_da)}</p><a className="mt-3 inline-block text-sm font-bold text-blue-700 underline" href={row.fonte_url} target="_blank" rel="noreferrer">Apri fonte ufficiale</a></article>)}</div>}
 </section>;
}
