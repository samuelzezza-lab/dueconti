import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const allowedOrigins = new Set(["https://prezzospesa.it", "https://www.prezzospesa.it"]);
const cors = (origin: string | null) => ({ ...(origin && allowedOrigins.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}), "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" });
const json = (body: unknown, status=200, origin: string | null=null) => new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store" } });
const rate = new Map<string,{count:number;reset:number}>();
function limited(key:string,max=20,windowMs=60000){const now=Date.now();if(rate.size>2000){for(const [k,v] of rate)if(v.reset<=now)rate.delete(k);}const old=rate.get(key);if(!old||old.reset<=now){rate.set(key,{count:1,reset:now+windowMs});return false;}old.count++;return old.count>max;}
async function sha(value:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,"0")).join("");}
function token(){return [...crypto.getRandomValues(new Uint8Array(32))].map(v=>v.toString(16).padStart(2,"0")).join("");}
Deno.serve(async req=>{
 const origin=req.headers.get("origin");const reply=(body:unknown,status=200)=>json(body,status,origin);
 if(origin&&!allowedOrigins.has(origin))return reply({error:"Origine non autorizzata."},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors(origin)});
 if(req.method!=="POST")return reply({error:"Metodo non consentito."},405);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!url||!key)return reply({error:"Backend non configurato."},503);
 const ip=(req.headers.get("cf-connecting-ip")??req.headers.get("x-forwarded-for")?.split(",")[0]??"unknown").slice(0,100);
 if(limited(await sha(ip+url),30,60000))return reply({error:"Troppe richieste. Riprova tra poco."},429);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init={})=>fetch(input,{...init,signal:AbortSignal.timeout(12000)})}});
 try{
  if(Number(req.headers.get("content-length")||0)>8192)return reply({error:"Richiesta troppo grande."},413);
  const raw=await req.text();if(new TextEncoder().encode(raw).byteLength>8192)return reply({error:"Richiesta troppo grande."},413);
  let body:Record<string,unknown>;try{body=JSON.parse(raw);}catch{return reply({error:"JSON non valido."},400);}
  if(!body||typeof body!=="object"||Array.isArray(body))return reply({error:"Richiesta non valida."},400);
  const action=String(body.action??"");
  if(action==="create"){
   const q=body.query&&typeof body.query==="object"&&!Array.isArray(body.query)?body.query as Record<string,unknown>:{};
   const product=String(q.product??"").trim().slice(0,80),city=String(q.city??"").trim().slice(0,60),target=Number(q.target_price),type=String(body.monitor_type??"price");
   if(!["offer","price"].includes(type))return reply({error:"Il monitoraggio appuntamenti richiede una fonte con disponibilità autorizzate e non è ancora attivabile."},409);
   if(product.length<2||!Number.isFinite(target)||target<=0||target>1000000)return reply({error:"Inserisci un prodotto e un prezzo obiettivo valido."},400);
   const ipHash=await sha(ip+url);
   const {count,error:countError}=await db.from("pi_engine_monitors").select("id",{count:"exact",head:true}).eq("ip_hash",ipHash).eq("status","active");
   if(countError)throw countError;
   if((count??0)>=5)return reply({error:"Hai già raggiunto il limite di 5 monitoraggi attivi per questo indirizzo. Elimina o metti in pausa un monitoraggio per crearne un altro."},429);
   const interval=Math.max(60,Math.min(1440,Number(body.interval_minutes)||60)),accessToken=token(),hash=await sha(accessToken);
   const {data,error}=await db.from("pi_engine_monitors").insert({access_token_hash:hash,ip_hash:ipHash,monitor_type:type,query:{product,city,target_price:target},interval_minutes:interval,next_check_at:new Date().toISOString(),expires_at:new Date(Date.now()+365*86400000).toISOString()}).select("id,monitor_type,query,status,interval_minutes,created_at").single();
   if(error)throw error;return reply({monitor:data,access_token:accessToken});
  }
  const accessToken=String(body.access_token??"");if(accessToken.length!==64||!/^[a-f0-9]+$/i.test(accessToken))return reply({error:"Codice di accesso non valido."},401);
  const hash=await sha(accessToken),{data:monitor,error}=await db.from("pi_engine_monitors").select("id,monitor_type,query,status,interval_minutes,created_at,ip_hash").eq("access_token_hash",hash).maybeSingle();
  if(error)throw error;if(!monitor)return reply({error:"Monitoraggio non trovato."},404);
  if(action==="events"){
   const {data:events,error:eventError}=await db.from("pi_engine_events").select("id,title,message,payload,created_at,read_at").eq("monitor_id",monitor.id).order("created_at",{ascending:false}).limit(50);
   if(eventError)throw eventError;return reply({monitor,events:events??[]});
  }
  if(action==="delete"){
   const {error:deleteError}=await db.from("pi_engine_monitors").delete().eq("id",monitor.id);
   if(deleteError)throw deleteError;
   return reply({deleted:true});
  }
  if(action==="pause"||action==="resume"){
   if(action==="resume"){
    const {count,error:countError}=await db.from("pi_engine_monitors").select("id",{count:"exact",head:true}).eq("ip_hash",monitor.ip_hash).eq("status","active");
    if(countError)throw countError;
    if((count??0)>=5&&monitor.status!=="active")return reply({error:"Hai già 5 monitoraggi attivi. Mettine in pausa o eliminane uno prima di riattivare questo."},429);
   }
   const status=action==="pause"?"paused":"active";
   const {data,error:updateError}=await db.from("pi_engine_monitors").update({status,updated_at:new Date().toISOString(),next_check_at:new Date().toISOString()}).eq("id",monitor.id).select("id,status").single();
   if(updateError)throw updateError;return reply({monitor:data});
  }
  return reply({error:"Azione non riconosciuta."},400);
 }catch(e){console.error("portale-engine-api",e);return reply({error:"Servizio temporaneamente non disponibile."},503);}
});