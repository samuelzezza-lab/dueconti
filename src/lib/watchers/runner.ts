import {createHash} from "node:crypto";
import {watcherDefinitions} from "./connectors/registry";
import {fetchOfficialFeed} from "./http";
import {parseOfficialFeed} from "./feed";
import type {WatcherResult} from "./types";
import {checkTariffariDocuments} from "./tariffari";
const base=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
async function rest(path:string,init?:RequestInit){
 if(!base||!key)throw new Error("Configurazione Supabase server mancante.");
 const res=await fetch(base+"/rest/v1/"+path,{...init,headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json",prefer:"return=representation",...(init?.headers||{})},cache:"no-store",signal:AbortSignal.timeout(15000)});
 const body=await res.text();if(!res.ok)throw new Error("Supabase HTTP "+res.status+": "+body.slice(0,400));return body?JSON.parse(body):null;
}
async function runOne(def:(typeof watcherDefinitions)[number]):Promise<WatcherResult>{
 const url=process.env[def.envUrl],sourceId=process.env[def.envSourceId];
 if(def.onDemandOnly||!url||!sourceId)return {watcher:def.key,status:"skipped",records:0,changes:0,message:"Feed ufficiale e fonte verificata non configurati; nessun accesso automatico eseguito."};
 let batchId:string|undefined;
 try{
  const sources=await rest("fonti?id=eq."+encodeURIComponent(sourceId)+"&select=id,stato,licenza,url");const source=sources?.[0];
  if(!source||source.stato!=="verificata"||!source.licenza)throw new Error("Fonte non registrata/verificata o licenza non documentata.");
  const pendingHash=createHash("sha256").update("pending:"+def.key+":"+new Date().toISOString()).digest("hex");
  const batches=await rest("import_batch",{method:"POST",body:JSON.stringify([{fonte_id:sourceId,nome_file:"watchdog:"+def.key,checksum:pendingHash,righe_totali:0,stato:"in_corso",log:{fase:"avvio"}}])});batchId=batches?.[0]?.id;
  const allowedHosts=def.allowedHosts.length?def.allowedHosts:[new URL(source.url).hostname];
  const fetched=await fetchOfficialFeed(url,allowedHosts);const records=parseOfficialFeed(fetched.text,fetched.contentType,def,allowedHosts);
  const checksum=createHash("sha256").update(fetched.text).digest("hex");
  if(batchId)await rest("import_batch?id=eq."+encodeURIComponent(batchId),{method:"PATCH",body:JSON.stringify({checksum,righe_totali:records.length,log:{etag:fetched.etag,last_modified:fetched.lastModified,fase:"validato"}})});
  const applied=await rest("rpc/apply_watch_snapshot",{method:"POST",body:JSON.stringify({p_source_id:sourceId,p_records:records})});
  if(batchId)await rest("import_batch?id=eq."+encodeURIComponent(batchId),{method:"PATCH",body:JSON.stringify({completato_il:new Date().toISOString(),righe_importate:records.length,stato:"completato",log:{changes:applied?.changes??0,changed_fields:applied?.changed_fields??0}})});
  return {watcher:def.key,status:(applied?.changes??0)>0?"updated":"unchanged",records:records.length,changes:applied?.changes??0,message:"Feed validato e snapshot registrato in transazione."};
 }catch(error){const message="Errore durante l’acquisizione o la validazione della fonte.";
  if(batchId)try{await rest("import_batch?id=eq."+encodeURIComponent(batchId),{method:"PATCH",body:JSON.stringify({stato:"fallito",log:{errore:message}})});}catch{}
  return {watcher:def.key,status:"failed",records:0,changes:0,message};
 }
}
export async function runWatchers(){const results:WatcherResult[]=[];for(const def of watcherDefinitions)results.push(await runOne(def));
 try{const tariff=await checkTariffariDocuments();for(const item of tariff.results)results.push({watcher:"tariffari_documenti",status:item.status==="review_required"?"updated":item.status==="failed"?"failed":"unchanged",records:1,changes:item.status==="review_required"?1:0,message:item.status==="review_required"?"Nuovo documento rilevato: revisione umana richiesta, prezzi non sovrascritti.":item.message??"Controllo documento completato."});}
 catch(e){results.push({watcher:"tariffari_documenti",status:"failed",records:0,changes:0,message:"Errore durante il controllo dei documenti tariffari."});}
 return {startedAt:new Date().toISOString(),results};}
