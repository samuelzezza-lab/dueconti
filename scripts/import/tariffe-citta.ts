import { readFile } from "node:fs/promises";
import { CATALOGO_PRESTAZIONI } from "../../src/config/catalogo-prestazioni";
import { TOP100_COMUNI } from "../../src/config/top100-comuni";

type CsvRow=Record<string,string>;
function parseCsv(input:string):CsvRow[]{const rows:string[][]=[];let row:string[]=[],cell="",q=false;for(let i=0;i<input.length;i++){const c=input[i],n=input[i+1];if(c==='"'&&q&&n==='"'){cell+='"';i++;}else if(c==='"')q=!q;else if(c===","&&!q){row.push(cell);cell="";}else if((c==="\n"||c==="\r")&&!q){if(c==="\r"&&n==="\n")i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell="";}else cell+=c;}row.push(cell);if(row.some(x=>x.trim()))rows.push(row);if(q)throw new Error("CSV con virgolette non chiuse.");const h=rows.shift()?.map(x=>x.trim().replace(/^\uFEFF/,""))??[];if(!h.length||new Set(h).size!==h.length)throw new Error("Header CSV non valido.");return rows.map(a=>Object.fromEntries(h.map((k,i)=>[k,a[i]??""])));}
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const required=["prestazione_slug","comune_istat_code","comune","regione","struttura","fonte_id","prezzo_euro","fonte_url","pubblicato_il","data_rilevazione","documento_checksum","verificato","licenza"];
const file=process.argv.find(x=>x.endsWith(".csv"))??"data/reali/tariffe-citta.csv",dry=process.argv.includes("--dry-run");
const rows=parseCsv(await readFile(file,"utf8"));
if(!rows.length)throw new Error("CSV senza righe.");
for(const h of required)if(!(h in rows[0]))throw new Error("Colonna obbligatoria mancante: "+h);
const slugs=new Set(CATALOGO_PRESTAZIONI.map(x=>x.slug)),cityNames=new Set(TOP100_COMUNI.map(x=>norm(x.nome)));
for(let i=0;i<rows.length;i++){const r=rows[i],line=i+2;if(!slugs.has(r.prestazione_slug))throw new Error("Prestazione non catalogata riga "+line);if(!cityNames.has(norm(r.comune)))throw new Error("Comune fuori Top 100 riga "+line);if(!/^\d{6}$/.test(r.comune_istat_code))throw new Error("Codice ISTAT comune non valido riga "+line);if(!r.struttura.trim()||!r.fonte_id.trim()||!r.licenza.trim())throw new Error("Struttura/fonte/licenza mancanti riga "+line);if(!r.fonte_url.startsWith("https://"))throw new Error("URL fonte non HTTPS riga "+line);if(!/^\d{4}-\d{2}-\d{2}$/.test(r.pubblicato_il)||!/^\d{4}-\d{2}-\d{2}$/.test(r.data_rilevazione))throw new Error("Date non ISO riga "+line);if(!/^[a-f0-9]{64}$/i.test(r.documento_checksum))throw new Error("SHA-256 documento mancante riga "+line);const price=Number(r.prezzo_euro.replace(",","."));if(!Number.isFinite(price)||price<=0)throw new Error("Prezzo non valido riga "+line);if(!["true","1","si"].includes(norm(r.verificato)))throw new Error("Import consentito solo per righe verificate manualmente riga "+line);if(!["struttura"].includes("struttura"))throw new Error("Fonte non ammessa");}
console.log(JSON.stringify({file,righe:rows.length,dryRun,comuni:[...new Set(rows.map(r=>r.comune))].length,prestazioni:[...new Set(rows.map(r=>r.prestazione_slug))].length},null,2));
if(dry)process.exit(0);
const base=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!base||!key)throw new Error("NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY richiesti (solo ambiente server).");
const headers={apikey:key,authorization:"Bearer "+key,"content-type":"application/json",prefer:"return=representation"};
async function api(path:string,method="GET",body?:unknown){const res=await fetch(base+"/rest/v1/"+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});const t=await res.text();if(!res.ok)throw new Error("Supabase "+res.status+" "+t.slice(0,500));return t?JSON.parse(t):null;}
for(const p of CATALOGO_PRESTAZIONI){let found=await api("prestazioni?slug=eq."+encodeURIComponent(p.slug)+"&select=id");let id=found?.[0]?.id;if(!id){const ins=await api("prestazioni","POST",{nome:p.nome,tipo:p.tipo,branca:p.branca,codice_nomenclatore:p.codiceNomenclatore,codice_verificato:p.codiceVerificato,slug:p.slug,attivo:true});id=ins?.[0]?.id;}if(!id)throw new Error("Impossibile creare prestazione "+p.slug);for(const alias of [p.nome,...p.alias]){const alias_normalizzato=norm(alias);const exists=await api("prestazioni_alias?alias_normalizzato=eq."+encodeURIComponent(alias_normalizzato)+"&select=id");if(!exists?.length)await api("prestazioni_alias","POST",{prestazione_id:id,alias_normalizzato});}}
let imported=0;
for(const r of rows){
 const source=await api("fonti?id=eq."+encodeURIComponent(r.fonte_id)+"&select=id,stato,licenza,url");const f=source?.[0];if(!f||f.stato!=="verificata"||!f.licenza)throw new Error("Fonte non verificata o senza licenza: "+r.fonte_id);
 if(f.url!==r.fonte_url)throw new Error("URL CSV diverso dalla fonte registrata: "+r.fonte_id);
 const prest=(await api("prestazioni?slug=eq."+encodeURIComponent(r.prestazione_slug)+"&select=id"))?.[0];if(!prest)throw new Error("Prestazione mancante "+r.prestazione_slug);
 let structures=await api("strutture?nome=eq."+encodeURIComponent(r.struttura)+"&comune=eq."+encodeURIComponent(r.comune)+"&select=id");let structureId=structures?.[0]?.id;
 if(!structureId){const city=TOP100_COMUNI.find(c=>norm(c.nome)===norm(r.comune));const inserted=await api("strutture","POST",{nome:r.struttura,comune:r.comune,regione:r.regione,tipo:"struttura_sanitaria",codice_istat_comune:r.comune_istat_code,fonte_id:r.fonte_id,fonte_url:r.fonte_url,aggiornato_il:r.data_rilevazione});structureId=inserted?.[0]?.id;}
 const dupe=await api("prezzi_privati?prestazione_id=eq."+prest.id+"&struttura_id=eq."+structureId+"&data_rilevazione=eq."+r.data_rilevazione+"&documento_checksum=eq."+r.documento_checksum+"&select=id");
 if(dupe?.length)continue;
 await api("prezzi_privati","POST",{prestazione_id:prest.id,struttura_id:structureId,prezzo_euro:Number(r.prezzo_euro.replace(",",".")),data_rilevazione:r.data_rilevazione,fonte:"struttura",verificato:true,approvato:true,fonte_url:r.fonte_url,fonte_id:r.fonte_id,listino_pubblicato_il:r.pubblicato_il,periodo_validita_da:r.periodo_validita_da||null,periodo_validita_a:r.periodo_validita_a||null,documento_checksum:r.documento_checksum,comune_istat_code:r.comune_istat_code,revisione_stato:"verificato",note:r.note||null});
 imported++;
}
console.log("Tariffe inserite:",imported);
