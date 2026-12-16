#!/usr/bin/env node
// Import CSV tracciato: fonte_id e URL ufficiale obbligatori.
import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {resolve,basename} from "node:path";
const [file,...flags]=process.argv.slice(2),dry=flags.includes("--dry-run");
const base=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,sourceId=process.env.RADAR_SOURCE_ID;
if(!file)throw new Error("Uso: node scripts/import/csv.mjs file.csv [--dry-run]");
const raw=await readFile(resolve(file),"utf8"),checksum=createHash("sha256").update(raw).digest("hex");
const lines=raw.replace(/^\uFEFF/,"").split(/\r?\n/).filter(Boolean),headers=(lines.shift()||"").split(",").map(x=>x.trim());
for(const h of ["entity_key","target_table","payload_json","periodo_riferimento","fonte_url","affidabilita"])if(!headers.includes(h))throw new Error("Colonna obbligatoria mancante: "+h);
if(!sourceId)throw new Error("RADAR_SOURCE_ID obbligatorio (fonte già verificata).");
if(dry){console.log(JSON.stringify({file:basename(file),checksum,rows:lines.length,fonte_id:sourceId,dryRun:true},null,2));process.exit(0);}
if(!base||!key)throw new Error("Configurazione Supabase server mancante.");
throw new Error("Per l'import CSV usare il feed normalizzato JSON del Watchdog o completare il parser CSV quotato prima di importare: nessun dato è stato scritto.");
