import {TOP100_COMUNI} from "../../src/config/top100-comuni";
import {z} from "zod";
const env=z.object({SUPABASE_URL:z.string().url(),SUPABASE_SERVICE_ROLE_KEY:z.string().min(20)}).parse(process.env);
const slug=(s:string)=>s.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const wait=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const out=[];
for(const city of TOP100_COMUNI){
 const q=encodeURIComponent(city.nome+", "+city.provincia+", Italia");
 const url="https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=it&q="+q;
 const response=await fetch(url,{headers:{"user-agent":"RadarItalia/1.0 (coordinate open data; contact: support@radaritalia.it)"},signal:AbortSignal.timeout(15000)});
 if(!response.ok)throw new Error("Nominatim HTTP "+response.status+" per "+city.nome);
 const data=await response.json() as {lat:string;lon:string;display_name:string}[];
 const hit=data[0];if(hit){out.push({slug:slug(city.nome),nome:city.nome,provincia:city.provincia,regione:city.regione,codice_istat_comune:city.codiceIstatComune||null,lat:Number(hit.lat),lng:Number(hit.lon),fonte:"OpenStreetMap Nominatim",fonte_url:url});}
 await wait(1100);
}
const r=await fetch(env.SUPABASE_URL+"/rest/v1/comuni_coordinate?on_conflict=slug",{method:"POST",headers:{apikey:env.SUPABASE_SERVICE_ROLE_KEY,authorization:"Bearer "+env.SUPABASE_SERVICE_ROLE_KEY,"content-type":"application/json",prefer:"resolution=merge-duplicates,return=representation"},body:JSON.stringify(out)});
if(!r.ok)throw new Error("Supabase "+r.status+" "+(await r.text()).slice(0,400));
console.log(JSON.stringify({comuni_geocodificati:out.length,non_trovati:TOP100_COMUNI.length-out.length},null,2));
