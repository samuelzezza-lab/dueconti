import { createHash } from "node:crypto";
import { FONTI_NORMATIVE_WATCH } from "../src/config/fonti-normative";
import { z } from "zod";
const env=z.object({NEXT_PUBLIC_SUPABASE_URL:z.string().url(),SUPABASE_SERVICE_ROLE_KEY:z.string().min(20)}).parse(process.env);
const headers={apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,"content-type":"application/json",prefer:"resolution=ignore-duplicates,return=minimal"};
async function db(path:string,init?:RequestInit){const r=await fetch(env.NEXT_PUBLIC_SUPABASE_URL+"/rest/v1/"+path,{...init,headers:{...headers,...(init?.headers||{})}});if(!r.ok)throw new Error("Supabase "+r.status+" "+(await r.text()).slice(0,250));return r;}
const schema=z.object({id:z.string(),ente:z.string(),url:z.string().url(),ambito:z.string()});
const eventi=[];
for(const raw of FONTI_NORMATIVE_WATCH){
 const fonte=schema.parse({id:raw.id,ente:raw.ente,url:raw.url,ambito:raw.ambito});
 try{
  const r=await fetch(fonte.url,{headers:{"user-agent":process.env.WATCHDOG_USER_AGENT||"RadarItalia-LegalWatch/1.0"},redirect:"error",signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw new Error("HTTP "+r.status);
  const html=await r.text();const normalized=html.replace(/\\s+/g," ").slice(0,1500000);
  const fingerprint=createHash("sha256").update(normalized).digest("hex");
  const title=fonte.ente+" — documento/indice da verificare";
  const payload={ambito:fonte.ambito,controllato_il:new Date().toISOString(),http_status:r.status,nota:"Variazione tecnica della pagina: revisione documentale obbligatoria; non equivale a nuovo atto normativo."};
  await db("watchdog_normativo_eventi",{method:"POST",body:JSON.stringify({fonte_codice:fonte.id,fonte_url:fonte.url,titolo:title,fingerprint,stato:"ufficiale_da_aggiornare",payload})});
  eventi.push({fonte:fonte.id,ok:true,fingerprint});
 }catch(e){eventi.push({fonte:fonte.id,ok:false,errore:e instanceof Error?e.message:"errore"});}
}
console.log(JSON.stringify({fonti:FONTI_NORMATIVE_WATCH.length,eventi},null,2));
if(eventi.some(x=>!x.ok))process.exitCode=1;
