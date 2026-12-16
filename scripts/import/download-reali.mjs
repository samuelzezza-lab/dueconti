#!/usr/bin/env node
import {mkdir,writeFile} from "node:fs/promises";
import {join} from "node:path";
const out=join(process.cwd(),"data/reali/raw");
await mkdir(out,{recursive:true});
const sources=[
 ["ministero-salute-strutture.csv","https://www.dati.salute.gov.it/sites/default/files/2025-01/Strutture_di_ricovero_pubbliche_presenti_nel_territorio_della_ASL.csv"],
 ["istat-tavole-nidi-2023.xlsx","https://www.istat.it/wp-content/uploads/2026/02/tavole_nidi_2023.xlsx"],
 ["giustizia-indicatori-civili.xlsx","https://datiestatistiche.giustizia.it/cmsresources/cms/documents/Indicatori_Civili.xlsx"],
 ["bancaditalia-conti-2024.pdf","https://www.bancaditalia.it/pubblicazioni/indagine-costo-cc/indagine-costo-cc2025/Indagine-costo-cc-2025.pdf"]
];
for(const [name,url] of sources){
 const response=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(60000),headers:{"user-agent":"RadarItalia-OpenDataImporter/1.0"}});
 if(!response.ok)throw new Error(`Download ${name}: HTTP ${response.status}`);
 const bytes=new Uint8Array(await response.arrayBuffer());
 if(bytes.length<100)throw new Error(`Download ${name}: risposta troppo piccola, possibile pagina di errore.`);
 const type=response.headers.get("content-type")||"";
 if(name.endsWith(".csv")&&!/csv|text|octet-stream/i.test(type))throw new Error(`Content-Type inatteso per ${name}: ${type}`);
 await writeFile(join(out,name),bytes);
 console.log(`OK ${name}: ${bytes.length} bytes`);
}
console.log("Download grezzi completati. XLSX/PDF non vengono importati automaticamente: richiedono normalizzazione e verifica.");
