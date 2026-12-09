import { mkdir, writeFile } from "node:fs/promises";
import { TOP100_COMUNI, MINISTERO_ASL_COMUNI_CSV, MINISTERO_STRUTTURE_RICOVERO_CSV } from "../../src/config/top100-comuni";

function parseCsv(input:string):string[][]{
 const first=input.split(/\r?\n/,1)[0]??"",delimiter=(first.split(";").length>first.split(",").length)?";":",";
 const out:string[][]=[];let row:string[]=[],cell="",quoted=false;
 for(let i=0;i<input.length;i++){const c=input[i],n=input[i+1];if(c==='"'&&quoted&&n==='"'){cell+='"';i++;}else if(c==='"')quoted=!quoted;else if(c===delimiter&&!quoted){row.push(cell);cell="";}else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&n==="\n")i++;row.push(cell);if(row.some(v=>v.trim()))out.push(row);row=[];cell="";}else cell+=c;}
 row.push(cell);if(row.some(v=>v.trim()))out.push(row);if(quoted)throw new Error("CSV Ministero Salute con virgolette non chiuse.");return out;
}
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
async function download(url:string){const r=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(60000)});if(!r.ok)throw new Error(url+" HTTP "+r.status);const type=r.headers.get("content-type")||"";if(!/csv|text|octet-stream/i.test(type))throw new Error("Content-Type inatteso "+type+" per "+url);return await r.text();}
function records(text:string){const [head,...rows]=parseCsv(text);return rows.map(a=>Object.fromEntries(head.map((h,i)=>[h,a[i]??""])));}
const [aslText,hospitalText]=await Promise.all([download(MINISTERO_ASL_COMUNI_CSV),download(MINISTERO_STRUTTURE_RICOVERO_CSV)]);
const aslRows=records(aslText),hospitalRows=records(hospitalText);
if(!aslRows.length||!hospitalRows.length)throw new Error("Dataset ministeriali vuoti: nessun file di copertura scritto.");
const normKey=(row:Record<string,string>,names:string[])=>Object.keys(row).find(k=>names.includes(norm(k)));
const aslComuneField=normKey(aslRows[0],["comune"]),aslNameField=normKey(aslRows[0],["denominazioneazienda"]),aslCodeField=normKey(aslRows[0],["codicecomune"]);
if(!aslComuneField||!aslNameField||!aslCodeField)throw new Error("Schema ASL-comuni non riconosciuto. Intestazioni: "+Object.keys(aslRows[0]).join(", "));
const hNameField=normKey(hospitalRows[0],["struttura"]),hComuneCodeField=normKey(hospitalRows[0],["comune"]),hTypeCodeField=normKey(hospitalRows[0],["codicetipostruttura"]);
if(!hNameField||!hComuneCodeField||!hTypeCodeField)throw new Error("Schema strutture ricovero non riconosciuto. Intestazioni: "+Object.keys(hospitalRows[0]).join(", "));
const output=TOP100_COMUNI.map(city=>{
 // Prima scelta: codice ISTAT a sei cifre. Evita omonimie tra Comuni.
 const codeMatches=aslRows.filter(r=>String(r[aslCodeField]).trim().padStart(6,"0")===city.codiceIstatComune);
 // Fallback conservativo per eventuali codici storici: nome esatto, mai prefissi generici.
 const matches=codeMatches.length?codeMatches:aslRows.filter(r=>{
  const n=norm(r[aslComuneField]);
  return n===norm(city.nome);
 });
 const cityCodes=[...new Set(matches.map(r=>String(r[aslCodeField]).trim()).filter(Boolean))];
 const hospitals=hospitalRows.filter(r=>cityCodes.includes(r[hComuneCodeField])).map(r=>r[hNameField]).filter(Boolean);
 const ao=hospitalRows.filter(r=>cityCodes.includes(r[hComuneCodeField])&&["0","2"].includes(r[hTypeCodeField].trim())).map(r=>r[hNameField]).filter(Boolean);
 const asls=[...new Set(matches.map(r=>r[aslNameField]).filter(Boolean))];
 return {...city,codiceIstatComune:cityCodes[0]??null,aslCompetenti:asls,struttureRicoveroPresenti:[...new Set(hospitals)],aziendeOspedalierePresenti:[...new Set(ao)],mappingStatus:matches.length?"risolto_da_anagrafe_ministeriale" as const:"non_trovato_nel_dataset_ministeriale" as const};
});
await mkdir("data/reali",{recursive:true});
await writeFile("data/reali/top100-copertura-sanitaria.json",JSON.stringify({generatedAt:new Date().toISOString(),sourceAsl:MINISTERO_ASL_COMUNI_CSV,sourceHospitals:MINISTERO_STRUTTURE_RICOVERO_CSV,aslDatasetYear:2024,records:output},null,2)+"\n");
console.log("Copertura ministeriale generata:",output.length,"comuni; ASL non risolte:",output.filter(x=>!x.aslCompetenti.length).length);
