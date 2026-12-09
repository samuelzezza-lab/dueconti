import {NextRequest,NextResponse} from "next/server";
import {timingSafeEqual} from "node:crypto";
export const runtime="nodejs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function authorized(req:NextRequest){
 const secret=process.env.ADMIN_SECRET;if(!secret)return false;
 const auth=req.headers.get("authorization")||"";
 const token=auth.startsWith("Bearer ")?auth.slice(7):auth.startsWith("Basic ")?(()=>{try{return atob(auth.slice(6)).split(":").slice(1).join(":")}catch{return ""}})():"";
 const a=Buffer.from(token),b=Buffer.from(secret);
 return a.length===b.length&&timingSafeEqual(a,b);
}
async function rest(path:string,method="GET",body?:unknown){
 const url=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)throw new Error("Supabase non configurato");
 const r=await fetch(url+"/rest/v1/"+path,{method,headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json",prefer:"return=representation"},...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok)throw new Error("Errore database "+r.status+": "+(await r.text()).slice(0,250));
 return r.json();
}
export async function POST(req:NextRequest){
 if(!authorized(req))return NextResponse.json({error:"Non autorizzato"},{status:401,headers:{"WWW-Authenticate":'Basic realm="Radar Italia Moderazione"'}});
 try{
  const form=await req.formData();const id=String(form.get("id")||"");const action=String(form.get("action")||"");
  if(!uuid.test(id)||!["approva","scarta"].includes(action))return NextResponse.json({error:"Richiesta non valida"},{status:400});
  const rows=await rest("segnalazioni_prezzi?id=eq."+id+"&stato=eq.in_attesa&select=id,prestazione_id,struttura_id,prezzo_euro,data_rilevazione,fonte_documentale,descrizione");
  const item=rows[0];if(!item)return NextResponse.json({error:"Segnalazione già gestita o non trovata"},{status:404});
  if(action==="approva"){
   if(!item.prestazione_id||!item.struttura_id||!Number.isFinite(Number(item.prezzo_euro))||Number(item.prezzo_euro)<=0)return NextResponse.json({error:"Segnalazione incompleta: servono prestazione, struttura e prezzo maggiore di zero."},{status:400});
   const structures=await rest("strutture?id=eq."+encodeURIComponent(item.struttura_id)+"&select=codice_istat_comune");
   await rest("prezzi_privati","POST",{prestazione_id:item.prestazione_id,struttura_id:item.struttura_id,comune_istat_code:structures?.[0]?.codice_istat_comune||null,prezzo_euro:item.prezzo_euro,data_rilevazione:item.data_rilevazione,fonte:"utente",verificato:true,approvato:true,note:item.descrizione||"Segnalazione utente approvata dalla moderazione"});
   await rest("segnalazioni_prezzi?id=eq."+id,"PATCH",{stato:"approvata"});
  }else await rest("segnalazioni_prezzi?id=eq."+id,"PATCH",{stato:"rifiutata"});
  const base=process.env.NEXT_PUBLIC_SITE_URL||"";
  if(action==="approva"&&base&&process.env.REVALIDATE_SECRET)await fetch(base+"/api/revalidate",{method:"POST",headers:{authorization:"Bearer "+process.env.REVALIDATE_SECRET}});
  return NextResponse.redirect(new URL("/admin/moderazione?esito="+action,req.url),303);
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Errore interno"},{status:500});}
}
