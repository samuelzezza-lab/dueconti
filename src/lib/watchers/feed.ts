import {createHash} from "node:crypto";
import {feedSchema,type Observation,type WatcherDefinition} from "./types";
import {validateImportRecord} from "../../../scripts/import/validate";
function parseCsv(input:string):Record<string,string>[] {
 const rows:string[][]=[];let row:string[]=[],cell="",quoted=false;
 for(let i=0;i<input.length;i++){const c=input[i],n=input[i+1];if(c==='"'&&quoted&&n==='"'){cell+='"';i++;}else if(c==='"')quoted=!quoted;else if(c===","&&!quoted){row.push(cell);cell="";}else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&n==="\n")i++;row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell="";}else cell+=c;}
 row.push(cell);if(row.some(v=>v.trim()))rows.push(row);if(quoted)throw new Error("CSV con virgolette non chiuse.");
 const headers=(rows.shift()||[]).map(v=>v.trim().replace(/^\uFEFF/,""));if(!headers.length||new Set(headers).size!==headers.length)throw new Error("Intestazioni CSV non valide.");
 return rows.map(values=>Object.fromEntries(headers.map((h,i)=>[h,values[i]??""])));
}
export function parseOfficialFeed(raw:string,contentType:string,watcher:WatcherDefinition,allowedHostsOverride?:string[]):Observation[]{
 const json=contentType.includes("json")||raw.trimStart().startsWith("[")||raw.trimStart().startsWith("{");
 const parsed:unknown=json?JSON.parse(raw):parseCsv(raw).map(row=>({...row,payload:JSON.parse(row.payload_json||"{}")}));
 const rows=Array.isArray(parsed)?parsed:(parsed as {data?:unknown}).data;
 const records=feedSchema.parse(rows),allowedHosts=allowedHostsOverride??watcher.allowedHosts;
 for(const record of records){try{validateImportRecord(record,watcher.allowedTargets,allowedHosts);}catch(error){throw new Error(watcher.key+": "+(error instanceof Error?error.message:"record non valido"));}}
 return records.map(r=>({...r,checksum:createHash("sha256").update(JSON.stringify({entity_key:r.entity_key,target_table:r.target_table,payload:r.payload,periodo_riferimento:r.periodo_riferimento,affidabilita:r.affidabilita,fonte_url:r.fonte_url})).digest("hex")}));
}
