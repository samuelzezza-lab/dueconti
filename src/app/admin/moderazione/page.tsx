import type {Metadata} from "next";
import {headers} from "next/headers";
import {NextResponse} from "next/server";
export const runtime="nodejs";
export const metadata:Metadata={title:"Moderazione — Radar Italia",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
function authOk(value:string|null,secret:string){if(!value)return false;const expected="Basic "+Buffer.from("admin:"+secret).toString("base64");return value===expected||value==="Bearer "+secret;}
async function getQueue(){
 const url=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)return {error:"Configura SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.",items:[]};
 const r=await fetch(url+"/rest/v1/segnalazioni_prezzi?stato=eq.in_attesa&select=id,prezzo_euro,data_rilevazione,fonte_documentale,descrizione,prestazioni(nome),strutture(nome,comune,regione)&order=creato_il.asc",{headers:{apikey:key,authorization:"Bearer "+key},cache:"no-store"});
 if(!r.ok)return {error:"Impossibile leggere la coda ("+r.status+").",items:[]};
 return {error:"",items:await r.json()};
}
export default async function ModerazionePage({searchParams}:{searchParams:Promise<{esito?:string}>}){
 const secret=process.env.ADMIN_SECRET;
 if(!secret)return <main className="wrap py-16"><h1 className="text-2xl font-black">Moderazione non configurata</h1><p className="mt-3">Imposta ADMIN_SECRET nei secrets del deployment.</p></main>;
 const h=await headers();
 if(!authOk(h.get("authorization"),secret))return <main className="wrap py-16"><h1 className="text-2xl font-black">Accesso amministrativo</h1><p className="mt-3">Accedi con autenticazione Basic (utente: admin, password: ADMIN_SECRET) oppure Bearer token.</p></main>;
 const {error,items}=await getQueue(),params=await searchParams;
 return <main className="wrap py-10"><p className="eyebrow">Area riservata</p><h1 className="mt-2 text-3xl font-black">Moderazione segnalazioni prezzi</h1><p className="mt-2 text-sm text-slate-600">Coda in attesa: {items.length}. L'approvazione pubblica il prezzo con fonte utente e verifica esplicita della moderazione.</p>{params.esito&&<p className="mt-4 rounded-lg bg-teal-50 p-3 text-sm font-bold text-teal-900">Operazione completata: {params.esito}</p>}{error&&<p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm">{error}</p>}<div className="mt-6 space-y-4">{items.map((x:any)=><article key={x.id} className="panel p-5"><h2 className="font-extrabold">{x.prestazioni?.nome||"Prestazione non specificata"}</h2><p className="mt-1 text-sm text-slate-600">{x.strutture?.nome||"Struttura non specificata"} · {x.strutture?.comune||"Comune non specificato"} ({x.strutture?.regione||"Regione non specificata"})</p><p className="mt-3 text-xl font-black">{Number(x.prezzo_euro).toLocaleString("it-IT",{style:"currency",currency:"EUR"})}</p><p className="mt-1 text-xs text-slate-500">Rilevato il {x.data_rilevazione} · {x.fonte_documentale||"Nessuna fonte allegata"}</p>{x.descrizione&&<p className="mt-3 text-sm">{x.descrizione}</p>}<div className="mt-4 flex flex-wrap gap-3"><form action="/api/admin/moderazione" method="post"><input type="hidden" name="id" value={x.id}/><input type="hidden" name="action" value="approva"/><button className="min-h-11 rounded-lg bg-teal-700 px-4 py-2 text-sm font-bold text-white">Approva e pubblica</button></form><form action="/api/admin/moderazione" method="post"><input type="hidden" name="id" value={x.id}/><input type="hidden" name="action" value="scarta"/><button className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700">Scarta</button></form></div></article>)}</div>{!items.length&&!error&&<p className="mt-8 rounded-xl bg-slate-50 p-6 text-sm">Nessuna segnalazione in attesa.</p>}</main>;
}
