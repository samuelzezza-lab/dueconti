#!/usr/bin/env node
// Import CSV validato: ogni riga porta entity_key, target_table, payload_json, affidabilita, fonte_url e periodo_riferimento.
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {resolve,basename} from "node:path";
const [file,...flags]=process.argv.slice(2),dry=flags.includes("--dry-run");
const base=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,sourceId=process.env.RADAR_SOURCE_ID;
if(!file)throw new Error("Uso: node scripts/import/csv.mjs file.csv [--dry-run]");
function parseCsv(text){
 const rows=[];let row=[],cell="",quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];
  if(c==='"'&&quoted&&n==='"'){cell+='"';i++;}
  else if(c==='"')quoted=!quoted;
  else if(c===","&&!quoted){row.push(cell);cell="";}
  else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&n==="\n")i++;row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell="";}
  else cell+=c;
 }
 row.push(cell);if(row.some(v=>v.trim()))rows.push(row);if(quoted)throw new Error("CSV con virgolette non chiuse.");
 const headers=(rows.shift()||[]).map(v=>v.trim().replace(/^\uFEFF/,""));
 if(!headers.length||new Set(headers).size!==headers.length)throw new Error("Intestazioni CSV non valide o duplicate.");
 const required=["entity_key","target_table","payload_json","affidabilita","fonte_url","periodo_riferimento"];
 for(const h of required)if(!headers.includes(h))throw new Error("Colonna obbligatoria mancante: "+h);
 return rows.map((values,index)=>{
  const row=Object.fromEntries(headers.map((h,i)=>[h,values[i]??""]));
  let payload;try{payload=JSON.parse(row.payload_json);}catch{throw new Error("payload_json non valido alla riga "+(index+2));}
  if(!row.entity_key||!row.periodo_riferimento||!row.fonte_url.startsWith("https://"))throw new Error("Campi obbligatori o URL HTTPS mancanti alla riga "+(index+2));
  if(!["prestazioni","tempi_attesa","tariffe_ssn","prezzi_privati","indicatori","strutture","diritti","conti_bancari"].includes(row.target_table))throw new Error("target_table non ammesso alla riga "+(index+2));
  if(!["ufficiale","stimata","segnalata_utenti"].includes(row.affidabilita))throw new Error("affidabilita non valida alla riga "+(index+2));
  if(row.target_table==="prestazioni"&&(!String(payload.nome||"").trim()||!["visita","esame","procedura"].includes(String(payload.tipo))||row.affidabilita!=="ufficiale"))throw new Error("Prestazione: nome, tipo e fonte ufficiale obbligatori alla riga "+(index+2));
  if(row.target_table==="tempi_attesa"&&(!["U","B","D","P"].includes(String(payload.classe))||!["ex_ante","ex_post"].includes(String(payload.tipo_rilevazione))))throw new Error("Tempi di attesa: classe e tipo rilevazione obbligatori alla riga "+(index+2));
  if(row.target_table==="prezzi_privati"&&row.affidabilita!=="ufficiale")throw new Error("Prezzi privati: ammessi solo listini ufficiali verificati alla riga "+(index+2));
  if(row.target_table==="indicatori"){
   const cat=String(payload.categoria||"").toLowerCase(),ind=String(payload.indicatore||"").toLowerCase(),note=String(payload.nota_metodologica||"").toLowerCase();
   if((cat.includes("nido")||cat.includes("prima_infanzia"))&&!row.periodo_riferimento.toLowerCase().includes("anno educativo"))throw new Error("Indicare l'anno educativo per i nidi alla riga "+(index+2));
   if((cat.includes("giustizia")||cat.includes("tribunal"))&&ind.includes("disposition time")&&(!note.includes("(pendenti / definiti) * 365")||!note.includes("stima")||!note.includes("non la durata media effettiva")))throw new Error("Disposition Time: formula e nota metodologica obbligatorie alla riga "+(index+2));
   if((cat.includes("pronto")||ind.includes("pronto soccorso"))&&(payload.territorio_tipo!=="struttura"||payload.ranking===true))throw new Error("Pronto soccorso: solo indicatori per struttura, senza ranking, riga "+(index+2));
  }
  const canonical={entity_key:row.entity_key,target_table:row.target_table,payload,periodo_riferimento:row.periodo_riferimento,affidabilita:row.affidabilita,fonte_url:row.fonte_url};
  return {...canonical,checksum:createHash("sha256").update(JSON.stringify(canonical)).digest("hex")};
 });
}
const raw=await readFile(resolve(file),"utf8"),records=parseCsv(raw),batchChecksum=createHash("sha256").update(raw).digest("hex");
if(!sourceId)throw new Error("RADAR_SOURCE_ID obbligatorio: deve identificare una fonte registrata e verificata.");
console.log(JSON.stringify({file:basename(file),checksum:batchChecksum,rows:records.length,fonte_id:sourceId,dryRun},null,2));
if(dry)process.exit(0);
if(!base||!key)throw new Error("Configurazione Supabase server mancante.");
const headers={apikey:key,authorization:"Bearer "+key,"content-type":"application/json",prefer:"return=representation"};
async function request(path,method,body){const r=await fetch(base+"/rest/v1/"+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});const t=await r.text();if(!r.ok)throw new Error("Supabase HTTP "+r.status+": "+t);return t?JSON.parse(t):null;}
const batches=await request("import_batch","POST",[{fonte_id:sourceId,nome_file:basename(file),checksum:batchChecksum,righe_totali:records.length,stato:"in_corso",log:{origine:"scripts/import/csv.mjs"}}]);
try{
 const result=await request("rpc/apply_watch_snapshot","POST",{p_source_id:sourceId,p_records:records});
 if(batches?.[0]?.id)await request("import_batch?id=eq."+encodeURIComponent(batches[0].id),"PATCH",{completato_il:new Date().toISOString(),righe_importate:records.length,stato:"completato",log:{risultato:result}});
 console.log(JSON.stringify(result,null,2));
}catch(error){
 if(batches?.[0]?.id)try{await request("import_batch?id=eq."+encodeURIComponent(batches[0].id),"PATCH",{stato:"fallito",log:{errore:error instanceof Error?error.message:"errore"}});}catch{}
 throw error;
}
