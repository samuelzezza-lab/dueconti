import {createHash} from "node:crypto";
import {FONTI_WATCH_COMPLETE} from "../src/config/fonti-normative";
import {z} from "zod";
const env=z.object({SUPABASE_URL:z.string().url(),SUPABASE_SERVICE_ROLE_KEY:z.string().min(20)}).parse(process.env);
const headers={apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,"content-type":"application/json",prefer:"resolution=merge-duplicates,return=representation"};
async function db(path:string,init?:RequestInit){const r=await fetch(env.SUPABASE_URL+"/rest/v1/"+path,{...init,headers:{...headers,...(init?.headers||{})}});if(!r.ok)throw new Error("Supabase "+r.status+" "+(await r.text()).slice(0,250));return r.json();}
const schema=z.object({id:z.string(),ente:z.string(),url:z.string().url(),ambito:z.string()});
const eventi:{fonte:string;ok:boolean;stato:string;errore?:string}[]=[];
for(const raw of FONTI_WATCH_COMPLETE){
 const fonte=schema.parse({id:raw.id,ente:raw.ente,url:raw.url,ambito:raw.ambito});
 try{
  const r=await fetch(fonte.url,{headers:{"user-agent":process.env.WATCHDOG_USER_AGENT||"RadarItalia-LegalWatch/1.0"},redirect:"follow",signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw new Error("HTTP "+r.status);
  const html=await r.text();
  const normalized=html.replace(/<script[\\s\\S]*?<\\/script>/gi," ").replace(/<style[\\s\\S]*?<\\/style>/gi," ").replace(/<[^>]+>/g," ").replace(/\\s+/g," ").trim().slice(0,1500000);
  const fingerprint=createHash("sha256").update(normalized).digest("hex");
  const existing=await db("watchdog_normativo_fonti?codice=eq."+encodeURIComponent(fonte.id)+"&select=fingerprint");
  const now=new Date().toISOString();
  if(!existing.length){
   await db("watchdog_normativo_fonti",{method:"POST",body:JSON.stringify({codice:fonte.id,ente:fonte.ente,fonte_url:fonte.url,fingerprint,ultimo_controllo:now,ultimo_http_status:r.status,aggiornato_il:now})});
   eventi.push({fonte:fonte.id,ok:true,stato:"baseline_iniziale"});
  }else{
   const changed=existing[0].fingerprint!==fingerprint;
   if(changed)await db("watchdog_normativo_eventi",{method:"POST",body:JSON.stringify({fonte_codice:fonte.id,fonte_url:fonte.url,titolo:fonte.ente+" — variazione da verificare",fingerprint,stato:"ufficiale_da_aggiornare",payload:{ambito:fonte.ambito,controllato_il:now,http_status:r.status,nota:"La variazione della pagina richiede revisione documentale; nessun regime o prezzo viene aggiornato automaticamente."}})});
   await db("watchdog_normativo_fonti?codice=eq."+encodeURIComponent(fonte.id),{method:"PATCH",body:JSON.stringify({fingerprint,ultimo_controllo:now,ultimo_http_status:r.status,aggiornato_il:now})});
   eventi.push({fonte:fonte.id,ok:true,stato:changed?"ufficiale_da_aggiornare":"nessuna_variazione"});
  }
 }catch(e){eventi.push({fonte:fonte.id,ok:false,stato:"errore",errore:e instanceof Error?e.message:"errore"});}
}
console.log(JSON.stringify({fonti:FONTI_WATCH_COMPLETE.length,eventi},null,2));
if(eventi.some(x=>!x.ok))process.exitCode=1;
