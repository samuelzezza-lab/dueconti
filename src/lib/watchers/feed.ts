import {createHash} from "node:crypto";
import {feedSchema,type Observation,type TargetTable,type WatcherDefinition} from "./types";
function parseCsv(input:string):Record<string,string>[] {
 const rows:string[][]=[];let row:string[]=[],cell="",quoted=false;
 for(let i=0;i<input.length;i++){const c=input[i],n=input[i+1];if(c==='"'&&quoted&&n==='"'){cell+='"';i++;}else if(c==='"')quoted=!quoted;else if(c===","&&!quoted){row.push(cell);cell="";}else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&n==="\n")i++;row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell="";}else cell+=c;}
 row.push(cell);if(row.some(v=>v.trim()))rows.push(row);if(quoted)throw new Error("CSV con virgolette non chiuse.");
 const headers=(rows.shift()||[]).map(v=>v.trim().replace(/^\uFEFF/,""));if(!headers.length||new Set(headers).size!==headers.length)throw new Error("Intestazioni CSV non valide.");
 return rows.map(values=>Object.fromEntries(headers.map((h,i)=>[h,values[i]??""])));
}
function validateDomainRules(record:Observation){
 const p=record.payload;
 if(record.target_table==="tempi_attesa"){
  if(!["U","B","D","P"].includes(String(p.classe)))throw new Error("Classe di priorità mancante o non valida.");
  if(!["ex_ante","ex_post"].includes(String(p.tipo_rilevazione)))throw new Error("I tempi devono distinguere ex_ante ed ex_post.");
  if(record.affidabilita==="segnalata_utenti")throw new Error("I tempi ufficiali non possono provenire da segnalazioni utenti.");
 }
 if(record.target_table==="prezzi_privati"&&record.affidabilita!=="ufficiale")throw new Error("I prezzi importati dai watcher devono provenire da listini ufficiali verificati.");
 if(record.target_table==="indicatori"){
  const category=String(p.categoria||"").toLowerCase(),indicator=String(p.indicatore||"").toLowerCase(),note=String(p.nota_metodologica||"").toLowerCase();
  if((category.includes("nido")||category.includes("prima_infanzia"))&&!record.periodo_riferimento.toLowerCase().includes("anno educativo"))throw new Error("Per i nidi indicare sempre l'anno educativo esatto.");
  if((category.includes("giustizia")||category.includes("tribunal"))&&indicator.includes("disposition time")){
   if(!note.includes("(pendenti / definiti) * 365")||!note.includes("stima")||!note.includes("non la durata media effettiva"))throw new Error("Il Disposition Time deve includere formula e avvertenza metodologica obbligatorie.");
  }
  if((category.includes("pronto")||indicator.includes("pronto soccorso"))&&p.territorio_tipo!=="struttura")throw new Error("Il pronto soccorso si pubblica solo come indicatore ufficiale per struttura, senza classifiche territoriali.");
 }
}
export function parseOfficialFeed(raw:string,contentType:string,watcher:WatcherDefinition,allowedHostsOverride?:string[]):Observation[]{
 const json=contentType.includes("json")||raw.trimStart().startsWith("[")||raw.trimStart().startsWith("{");
 const parsed:unknown=json?JSON.parse(raw):parseCsv(raw).map(row=>({...row,payload:JSON.parse(row.payload_json||"{}")}));
 const rows=Array.isArray(parsed)?parsed:(parsed as {data?:unknown}).data;
 const records=feedSchema.parse(rows);
 for(const record of records){
  if(!watcher.allowedTargets.includes(record.target_table as TargetTable))throw new Error("Target non ammesso per il connettore "+watcher.key);
  const host=new URL(record.fonte_url).hostname;if(!watcher.allowedHosts.some(h=>host===h||host.endsWith("."+h)))throw new Error("fonte_url fuori dominio autorizzato.");
  validateDomainRules(record);
 }
 return records.map(r=>({...r,checksum:createHash("sha256").update(JSON.stringify({entity_key:r.entity_key,target_table:r.target_table,payload:r.payload,periodo_riferimento:r.periodo_riferimento,affidabilita:r.affidabilita,fonte_url:r.fonte_url})).digest("hex")}));
}
