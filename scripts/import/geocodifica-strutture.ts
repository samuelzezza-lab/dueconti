import {z} from "zod";
const env=z.object({SUPABASE_URL:z.string().url(),SUPABASE_SERVICE_ROLE_KEY:z.string().min(20)}).parse(process.env);
const base=env.SUPABASE_URL+"/rest/v1/",key=env.SUPABASE_SERVICE_ROLE_KEY;
const headers={apikey:key,authorization:"Bearer "+key,"content-type":"application/json",prefer:"return=minimal"};
const slug=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const wait=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const r=await fetch(base+"strutture?lat=is.null&select=id,nome,comune,provincia,regione&limit=50",{headers,cache:"no-store"});
if(!r.ok)throw new Error("Supabase "+r.status+" "+(await r.text()).slice(0,300));
const structures=await r.json() as {id:string;nome:string;comune:string;provincia:string;regione:string}[];
let updated=0,unmatched=0;
for(const s of structures){
 if(!s.nome||!s.comune){unmatched++;continue;}
 const q=encodeURIComponent([s.nome,s.comune,s.provincia,s.regione,"Italia"].filter(Boolean).join(", "));
 const url="https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&q="+q;
 try{
  const response=await fetch(url,{headers:{"user-agent":"RadarItalia/1.0 (+https://github.com/samuelzezza-lab/dueconti)"},signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error("Nominatim HTTP "+response.status);
  const hits=await response.json() as {lat:string;lon:string;category?:string;class?:string;type?:string;display_name:string}[];
  const hit=hits.find(x=>(x.category||x.class)==="amenity"&&["hospital","clinic","doctors"].includes(x.type||"")||(x.category||x.class)==="healthcare");
  if(hit){
   const patch=await fetch(base+"strutture?id=eq."+encodeURIComponent(s.id),{method:"PATCH",headers,body:JSON.stringify({lat:Number(hit.lat),lng:Number(hit.lon),coordinate_fonte:"OpenStreetMap Nominatim",coordinate_url:url,coordinate_verificato_il:new Date().toISOString()})});
   if(!patch.ok)throw new Error("Update Supabase "+patch.status);
   updated++;
  }else unmatched++;
 }catch(e){console.error(s.nome,e instanceof Error?e.message:e);unmatched++;}
 await wait(1100);
}
console.log(JSON.stringify({scansionate:structures.length,coordinate_aggiornate:updated,non_trovate:unmatched},null,2));
