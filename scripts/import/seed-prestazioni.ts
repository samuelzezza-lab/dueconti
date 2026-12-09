import { CATALOGO_PRESTAZIONI } from "../../src/config/catalogo-prestazioni";
const base=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,sourceId=process.env.RADAR_NOMENCLATORE_SOURCE_ID;
if(!base||!key||!sourceId)throw new Error("Impostare URL, SERVICE_ROLE_KEY e RADAR_NOMENCLATORE_SOURCE_ID.");
const headers={apikey:key,authorization:"Bearer "+key,"content-type":"application/json",prefer:"return=representation"};
async function api(path:string,method="GET",body?:unknown){const r=await fetch(base+"/rest/v1/"+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:"no-store"});const t=await r.text();if(!r.ok)throw new Error("Supabase "+r.status+": "+t.slice(0,400));return t?JSON.parse(t):null;}
const src=(await api("fonti?id=eq."+encodeURIComponent(sourceId)+"&select=id,stato,licenza,url"))?.[0];
if(!src||src.stato!=="verificata"||!src.licenza)throw new Error("Fonte nomenclatore non verificata o senza licenza.");
for(const p of CATALOGO_PRESTAZIONI){
 const query=await api("prestazioni?slug=eq."+encodeURIComponent(p.slug)+"&select=id");
 const payload={nome:p.nome,tipo:p.tipo,branca:p.branca,codice_nomenclatore:p.codiceNomenclatore,codice_verificato:p.codiceVerificato,slug:p.slug,attivo:true,fonte_id:sourceId,fonte_url:src.url};
 let id=query?.[0]?.id;
 if(id)await api("prestazioni?id=eq."+encodeURIComponent(id),"PATCH",payload);
 else id=(await api("prestazioni","POST",payload))?.[0]?.id;
 if(!id)throw new Error("Seed fallito: "+p.slug);
 for(const a of [p.nome,...p.alias]){const alias_normalizzato=a.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");const exists=await api("prestazioni_alias?alias_normalizzato=eq."+encodeURIComponent(alias_normalizzato)+"&select=id");if(!exists?.length)await api("prestazioni_alias","POST",{prestazione_id:id,alias_normalizzato});}
}
console.log("Catalogo normalizzato:",CATALOGO_PRESTAZIONI.length,"prestazioni; codici verificati:",CATALOGO_PRESTAZIONI.filter(p=>p.codiceVerificato).length);
