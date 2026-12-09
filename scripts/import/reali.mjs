#!/usr/bin/env node
import {spawn} from "node:child_process";
import {fileURLToPath} from "node:url";
import {dirname,resolve} from "node:path";
const root=resolve(dirname(fileURLToPath(import.meta.url)),"../..");
const tasks=[
 ["RADAR_SOURCE_BANCADITALIA_ID","data/reali/bancaditalia_conti_2024.csv"],
 ["RADAR_SOURCE_ISTAT_ID","data/reali/istat_nidi_2023_2024.csv"]
];
const dry=process.argv.includes("--dry-run");
const download=spawn(process.execPath,[resolve(root,"scripts/import/download-reali.mjs")],{cwd:root,stdio:"inherit",env:process.env});
const downloadCode=await new Promise((ok,fail)=>{download.on("error",fail);download.on("exit",v=>ok(v??1));});
if(downloadCode!==0)throw new Error("Download dei file ufficiali non completato: nessun CSV è stato importato.");
for(const [sourceEnv,file] of tasks){
 const sourceId=process.env[sourceEnv];
 if(!sourceId)throw new Error(`Variabile ${sourceEnv} mancante: registra prima la fonte verificata in Supabase e copia il suo ID.`);
 const child=spawn(process.execPath,[resolve(root,"scripts/import/csv.mjs"),resolve(root,file),...(dry?["--dry-run"]:[])],{cwd:root,stdio:"inherit",env:{...process.env,RADAR_SOURCE_ID:sourceId}});
 const code=await new Promise((ok,fail)=>{child.on("error",fail);child.on("exit",c=>ok(c??1));});
 if(code!==0)throw new Error(`Import fallito per ${file} (exit ${code}). Batch precedenti restano registrati; correggi e rilancia in modo idempotente.`);
}
console.log("Batch CSV ufficiali importati. I file grezzi XLSX/PDF restano in data/reali/raw per normalizzazione separata.");
