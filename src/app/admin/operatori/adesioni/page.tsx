import { headers } from "next/headers";
import type { Metadata } from "next";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title:"Candidature operatori — Area riservata", robots:{index:false,follow:false} };

function authorized(value:string|null,secret:string) {
  if(!value) return false;
  const expected="Basic "+Buffer.from("admin:"+secret).toString("base64");
  return value===expected || value==="Bearer "+secret;
}
async function loadRequests() {
  const base=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!base||!key) return {error:"Configura SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.",items:[]};
  const url=new URL(base+"/rest/v1/richieste_adesione_operatori");
  url.searchParams.set("select","id,categoria,nome_attivita,ragione_sociale,partita_iva,referente,email,telefono,sito_web,comune,provincia,indirizzo,servizi_offerti,url_listino,url_feed,note_licenza,dichiara_titolo_dati,consente_contatto,stato,nota_interna,created_at");
  url.searchParams.set("order","created_at.desc");url.searchParams.set("limit","100");
  const response=await fetch(url,{headers:{apikey:key,authorization:"Bearer "+key},cache:"no-store"});
  if(!response.ok)return {error:"Errore durante la lettura delle candidature ("+response.status+").",items:[]};
  return {error:"",items:await response.json()};
}
const labels:Record<string,string>={sanita:"Sanità",dentisti:"Dentisti",veterinari:"Veterinari",auto:"Auto",casa:"Casa"};
export default async function OperatorRequestsAdmin({searchParams}:{searchParams:Promise<{esito?:string}>}) {
  const secret=process.env.ADMIN_SECRET;
  if(!secret)return <main className="wrap py-16"><h1 className="text-2xl font-black">Area non configurata</h1><p className="mt-3">Imposta ADMIN_SECRET.</p></main>;
  const h=await headers();
  if(!authorized(h.get("authorization"),secret))return <main className="wrap py-16"><h1 className="text-2xl font-black">Accesso amministrativo</h1><p className="mt-3">Accedi con utente admin e password ADMIN_SECRET.</p></main>;
  const [{error,items},params]=await Promise.all([loadRequests(),searchParams]);
  return <main className="wrap py-10"><p className="eyebrow">Area riservata</p><h1 className="mt-2 text-3xl font-black">Candidature operatori</h1><p className="mt-2 text-sm text-slate-600">Le candidature non vengono pubblicate automaticamente. Verifica attività, sede, titolarità dei dati e autorizzazione al riutilizzo prima di creare una scheda pubblica.</p>
    {params.esito&&<p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm font-bold text-emerald-900">Stato aggiornato.</p>}
    {error&&<p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm">{error}</p>}
    <div className="mt-7 space-y-4">{items.map((item:any)=><article key={item.id} className="panel p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><span className="eyebrow">{labels[item.categoria]||item.categoria}</span><h2 className="mt-2 text-xl font-extrabold">{item.nome_attivita}</h2><p className="mt-1 text-sm text-slate-500">{item.ragione_sociale||"Ragione sociale non indicata"} · {item.comune}{item.provincia?", "+item.provincia:""}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold">{item.stato}</span></div>
      <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2"><p><b>Referente:</b> {item.referente}</p><p><b>Email:</b> <a className="underline" href={"mailto:"+item.email}>{item.email}</a></p>{item.telefono&&<p><b>Telefono:</b> {item.telefono}</p>}{item.partita_iva&&<p><b>Partita IVA:</b> {item.partita_iva}</p>}{item.indirizzo&&<p><b>Indirizzo:</b> {item.indirizzo}</p>}{item.sito_web&&<p><b>Sito:</b> <a className="underline" href={item.sito_web} target="_blank" rel="noreferrer">{item.sito_web}</a></p>}</div>
      <div className="mt-4 rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Servizi offerti</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{item.servizi_offerti}</p></div>
      <div className="mt-4 flex flex-wrap gap-4 text-sm">{item.url_listino&&<a className="font-bold text-blue-700 underline" href={item.url_listino} target="_blank" rel="noreferrer">Listino ↗</a>}{item.url_feed&&<a className="font-bold text-blue-700 underline" href={item.url_feed} target="_blank" rel="noreferrer">Feed/API ↗</a>}</div>
      <p className="mt-3 text-sm text-slate-600"><b>Licenza dichiarata:</b> {item.note_licenza||"Non indicata"}</p><p className="mt-2 text-xs text-slate-500">Ricevuta il {new Date(item.created_at).toLocaleString("it-IT")} · Titolarità dichiarata: {item.dichiara_titolo_dati?"sì":"no"} · Contatto autorizzato: {item.consente_contatto?"sì":"no"}</p>
      <form action="/api/admin/operatori/adesioni" method="post" className="mt-5 grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-[1fr_2fr_auto]"><input type="hidden" name="id" value={item.id}/><select className="field" name="stato" defaultValue={item.stato}><option value="ricevuta">Ricevuta</option><option value="in_verifica">In verifica</option><option value="approvata">Verificata / approvata</option><option value="rifiutata">Rifiutata</option></select><input className="field" name="nota_interna" defaultValue={item.nota_interna||""} placeholder="Nota interna (mai pubblicata)" maxLength={1000}/><button className="primary" type="submit">Salva stato</button></form>
    </article>)}</div>
    {!items.length&&!error&&<p className="panel mt-6 p-6 text-sm text-slate-600">Nessuna candidatura ricevuta.</p>}
  </main>;
}
