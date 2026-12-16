import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
type TMEvent = {
 id?:string;name?:string;url?:string;info?:string;pleaseNote?:string;
 dates?:{start?:{dateTime?:string;localDate?:string;localTime?:string};status?:{code?:string}};
 priceRanges?:Array<{min?:number;max?:number;currency?:string}>;
 classifications?:Array<{segment?:{name?:string};genre?:{name?:string}}>;
 images?:Array<{url?:string;ratio?:string;width?:number}>;
 _embedded?:{venues?:Array<{name?:string;city?:{name?:string};address?:{line1?:string};postalCode?:string}>};
};
const timedFetch: typeof fetch = (input, init = {}) => fetch(input, { ...init, signal: AbortSignal.timeout(12000) });
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const category=(e:TMEvent)=>{
 const s=(e.classifications||[]).map(x=>[x.segment?.name,x.genre?.name].filter(Boolean).join(" ")).join(" ").toLowerCase();
 const all=((e.name||"")+" "+(e.info||"")+" "+s).toLowerCase();
 if(/music|musica|concert/.test(all))return "Musica";
 if(/sport|football|basket|tennis|volley/.test(all))return "Sport";
 if(/arts|theatre|theater|culture|cultura|museum|opera|dance/.test(all))return "Cultura";
 if(/festival|fair|fiera/.test(all))return "Festival";
 if(/food|gastronomy/.test(all))return "Food";
 return "Altro";
};
Deno.serve(async(req)=>{
 if(req.method!=="POST")return json({error:"Metodo non consentito."},405);
 const url=Deno.env.get("SUPABASE_URL"),serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!serviceKey)return json({error:"Configurazione Supabase incompleta."},500);
 const supabase=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:timedFetch}});
 const supplied=req.headers.get("x-fuorisede-cron-secret");
 const {data:cronSecret,error:secretError}=await supabase.rpc("fuorisede_get_event_cron_secret");
 if(secretError||!cronSecret||supplied!==cronSecret)return json({error:"Non autorizzato."},401);
 const {data:key,error:keyError}=await supabase.rpc("fuorisede_get_ticketmaster_key");
 if(keyError)return json({error:"Impossibile leggere la chiave Ticketmaster dal Vault."},500);
 if(!key)return json({error:"Manca la chiave API Ticketmaster: aggiungi fuorisede_ticketmaster_api_key nel Vault Supabase."},503);
 const {data:claimed,error:claimError}=await supabase.rpc("fuorisede_claim_event_run");
 if(claimError)return json({error:"Impossibile avviare il controllo periodico."},500);
 if(!claimed)return json({ok:true,skipped:true,message:"Controllo già eseguito nelle ultime sei ore."});
 const {data:cities,error:citiesError}=await supabase.from("fuorisede_activity_cities").select("city").order("city");
 if(citiesError)return json({error:"Impossibile leggere le città."},500);
 const now=new Date(),start=now.toISOString().replace(/\.\d{3}Z$/,"Z"),end=new Date(now.getTime()+180*86400000).toISOString().replace(/\.\d{3}Z$/,"Z");
 let scanned=0,stored=0,failed=0;
 for(let offset=0;offset<cities.length;offset+=4){
  const batch=cities.slice(offset,offset+4);
  await Promise.all(batch.map(async({city})=>{
   const params=new URLSearchParams({apikey:key,countryCode:"IT",city,size:"50",sort:"date,asc",startDateTime:start,endDateTime:end,locale:"it"});
   try{
    const response=await fetch("https://app.ticketmaster.com/discovery/v2/events.json?"+params.toString(),{headers:{"Accept":"application/json"},signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error("Ticketmaster HTTP "+response.status);
    const payload=await response.json() as {_embedded?:{events?:TMEvent[]}};
    scanned++;
    const rows=(payload._embedded?.events||[]).filter(e=>e.id&&e.name&&e.url&&e.dates?.start?.dateTime&&!["cancelled","offsale"].includes(e.dates?.status?.code||"")).flatMap(e=>{
     const venue=e._embedded?.venues?.[0],venueCity=venue?.city?.name;
     if(!venueCity||normalize(venueCity)!==normalize(city))return [];
     const price=e.priceRanges?.find(p=>p.currency==="EUR")||e.priceRanges?.[0];
     const image=e.images?.slice().sort((a,b)=>(b.ratio==="16_9"?1:0)-(a.ratio==="16_9"?1:0)||(b.width||0)-(a.width||0))[0]?.url||null;
     return [{city,title:e.name!.slice(0,220),summary:(e.info||e.pleaseNote||null)?.slice(0,1200),category:category(e),venue:venue?.name||null,address:[venue?.address?.line1,venue?.postalCode].filter(Boolean).join(", ")||null,starts_at:e.dates!.start!.dateTime!,price_text:price?(price.min===price.max?price.min+" "+(price.currency||"EUR"):"da "+price.min+" a "+price.max+" "+(price.currency||"EUR")):null,image_url:image,source_name:"Ticketmaster",source_url:e.url!,status:"published",fingerprint:"ticketmaster:"+e.id,checked_at:new Date().toISOString(),updated_at:new Date().toISOString()}];
    });
    if(rows.length){const {error}=await supabase.from("fuorisede_city_events").upsert(rows,{onConflict:"fingerprint"});if(error)throw error;stored+=rows.length;}
   }catch{failed++;}
  }));
 }
 await supabase.from("fuorisede_city_events").update({status:"expired",updated_at:new Date().toISOString()}).lt("starts_at",new Date(Date.now()-86400000).toISOString()).eq("status","published");
 return json({ok:true,cities:cities.length,scanned,stored,failed,checked_at:new Date().toISOString()});
});