#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";

const [table,file,...flags]=process.argv.slice(2);
const dryRun=flags.includes("--dry-run");
const allowed=new Set(["prestazioni","tempi_attesa","tariffe_ssn","prezzi_privati","indicatori","conti_bancari","professionisti"]);
if(!allowed.has(table)||!file){console.error("Uso: node scripts/import-csv.mjs <tabella> <file.csv> [--dry-run]");process.exit(1);}
const base=process.env.NEXT_PUBLIC_SUPABASE_URL, key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!dryRun&&(!base||!key)){console.error("Configura URL Supabase e SUPABASE_SERVICE_ROLE_KEY nell'ambiente server.");process.exit(1);}
function csv(text){
 const rows=[];let row=[],cell="",quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i],n=text[i+1];if(c==='"'&&quoted&&n==='"'){cell+='"';i++;}else if(c==='"')quoted=!quoted;else if(c===","&&!quoted){row.push(cell);cell="";}else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&n==="\n")i++;row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell="";}else cell+=c;}
 row.push(cell);if(row.some(v=>v.trim()))rows.push(row);if(quoted)throw Error("CSV non valido: virgolette non chiuse.");
 const headers=(rows.shift()||[]).map(v=>v.trim().replace(/^\uFEFF/,""));
 if(new Set(headers).size!==headers.length)throw Error("Intestazioni CSV duplicate.");
 if(!headers.includes("fonte_url"))throw Error("La colonna fonte_url è obbligatoria.");
 return rows.map((values,i)=>{const r=Object.fromEntries(headers.map((h,j)=>[h,(values[j]??"").trim()||null]));if(!r.fonte_url||!/^https?:\/\//i.test(r.fonte_url))throw Error(`Riga ${i+2}: fonte_url HTTP(S) obbligatoria.`);return r;});
}
const raw=await readFile(file,"utf8"), records=csv(raw), checksum=createHash("sha256").update(raw).digest("hex");
console.log(JSON.stringify({tabella:table,file:basename(file),righe:records.length,checksum,dryRun},null,2));
if(dryRun)process.exit(0);
const response=await fetch(`${base}/rest/v1/${table}`,{method:"POST",headers:{apikey:key,Authorization:`Bearer ${key}`,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify(records)});
if(!response.ok){console.error(`Import rifiutato HTTP ${response.status}: ${await response.text()}`);process.exit(1);}
const batch=await fetch(`${base}/rest/v1/import_batch`,{method:"POST",headers:{apikey:key,Authorization:`Bearer ${key}`,"Content-Type":"application/json",Prefer:"return=minimal"},body:JSON.stringify({nome_file:basename(file),checksum,righe_totali:records.length,righe_importate:records.length,righe_scartate:0,stato:"completato",completato_il:new Date().toISOString(),log:{tabella:table,nota:"Import via script CSV"}})});
if(!batch.ok){console.error("Dati importati, ma non è stato possibile registrare il batch:",await batch.text());process.exit(1);}
console.log(`Import completato e registrato: ${records.length} righe in ${table}.`);
