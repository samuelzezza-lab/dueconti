import { mkdir, writeFile } from "node:fs/promises";
import { TOP100_COMUNI, MINISTERO_ASL_COMUNI_CSV, MINISTERO_STRUTTURE_RICOVERO_CSV } from "../../src/config/top100-comuni";

function parseCsv(input: string): string[][] {
 const out:string[][]=[];let row:string[]=[],cell="",quoted=false;
 for(let i=0;i<input.length;i++){const c=input[i],n=input[i+1];
  if(c==='"'&&quoted&&n==='"'){cell+='"';i++;}
  else if(c==='"')quoted=!quoted;
  else if(c===","&&!quoted){row.push(cell);cell="";}
  else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&n==="\n")i++;row.push(cell);if(row.some(v=>v.trim()))out.push(row);row=[];cell="";}
  else cell+=c;
 }
 row.push(cell);if(row.some(v=>v.trim()))out.push(row);if(quoted)throw new Error("CSV Ministero Salute con virgolette non chiuse.");return out;
}
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
function value(row:Record<string,string>,names:string[]){for(const [k,v] of Object.entries(row))if(names.includes(norm(k))&&v.trim())return v.trim();return "";}
async function csv(url:string){const r=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(60000)});if(!r.ok)throw new Error(url+" HTTP "+r.status);const type=r.headers.get("content-type")||"";if(!/csv|text|octet-stream/i.test(type))throw new Error("Content-Type inatteso "+type+" per "+url);return await r.text();}
const aslText=await csv(MINISTERO_ASL_COMUNI_CSV), hospitalText=await csv(MINISTERO_STRUTTURE_RICOVERO_CSV);
function records(text:string){const [head,...rows]=parseCsv(text);return rows.map(a=>Object.fromEntries(head.map((h,i)=>[h,a[i]??""])));}
const aslRows=records(aslText),hospitalRows=records(hospitalText);
if(!aslRows.length||!hospitalRows.length)throw new Error("Dataset ministeriali vuoti: nessun file di copertura scritto.");
const aslKeys=Object.keys(aslRows[0]);const aslComuneField=aslKeys.find(k=>["comune","denominazionecomune","comunedenominazione"].includes(norm(k)));
const aslNameField=aslKeys.find(k=>["asl","denominazioneasl","aziendaunitasanitarialocale","azienda"].includes(norm(k)));
if(!aslComuneField||!aslNameField)throw new Error("Schema ASL-comuni non riconosciuto. Intestazioni ricevute: "+aslKeys.join(", "));
const hKeys=Object.keys(hospitalRows[0]);const hComuneField=hKeys.find(k=>["comune","denominazionecomune","comunedenominazione"].includes(norm(k)));
const hNameField=hKeys.find(k=>["denominazionestruttura","denominazionestrutturadiricovero","struttura","denominazione"].includes(norm(k)));
if(!hComuneField||!hNameField)throw new Error("Schema strutture ricovero non riconosciuto. Intestazioni: "+hKeys.join(", "));
const codeField=aslKeys.find(k=>["codicecomune","codiceistatcomune","codiceistat"].includes(norm(k)));
const output=TOP100_COMUNI.map(city=>{
 const matches=aslRows.filter(r=>norm(r[aslComuneField])===norm(city.nome));
 const hospitals=hospitalRows.filter(r=>norm(r[hComuneField])===norm(city.nome)).map(r=>r[hNameField]).filter(Boolean);
 return {...city,codiceIstatComune:codeField?matches.map(r=>r[codeField]).find(Boolean)??null:null,aslCompetenti:[...new Set(matches.map(r=>r[aslNameField]).filter(Boolean))],aziendeOspedalierePresenti:[...new Set(hospitals)],mappingStatus:matches.length?"risolto_da_anagrafe_ministeriale" as const:"non_trovato_nel_dataset_ministeriale" as const};
});
await mkdir("data/reali",{recursive:true});
await writeFile("data/reali/top100-copertura-sanitaria.json",JSON.stringify({generatedAt:new Date().toISOString(),sourceAsl:MINISTERO_ASL_COMUNI_CSV,sourceHospitals:MINISTERO_STRUTTURE_RICOVERO_CSV,aslDatasetYear:2024,records:output},null,2)+"\n");
console.log("Copertura ministeriale generata:",output.length,"comuni; ASL non risolte:",output.filter(x=>!x.aslCompetenti.length).length);
