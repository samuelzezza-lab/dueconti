import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const allowedOrigins = new Set(["https://prezzospesa.it", "https://www.prezzospesa.it"]);
const cors = (origin: string | null) => ({ ...(origin && allowedOrigins.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}), "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" });
const json = (body: unknown, status=200, origin: string | null=null) => new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store" } });
const rate = new Map<string,{count:number;reset:number}>();
function limited(key:string,max=20,windowMs=60000){const now=Date.now();if(rate.size>2000){for(const [k,v] of rate)if(v.reset<=now)rate.delete(k);}const old=rate.get(key);if(!old||old.reset<=now){rate.set(key,{count:1,reset:now+windowMs});return false;}old.count++;return old.count>max;}
async function sha(value:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,"0")).join("");}
function token(){return [...crypto.getRandomValues(new Uint8Array(32))].map(v=>v.toString(16).padStart(2,"0")).join("");}
function safeEqual(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
function validGtin(value:string){if(![8,12,13,14].includes(value.length)||!/^\d+$/.test(value))return false;let sum=0;for(let i=0;i<value.length-1;i++){const digit=Number(value[value.length-2-i]);sum+=digit*(i%2===0?3:1);}return (10-(sum%10))%10===Number(value[value.length-1]);}
function b64url(bytes:Uint8Array){return btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");}
function fromB64url(value:string){const s=value.replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(s+"=".repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));}
const allowedPushHosts=["fcm.googleapis.com","updates.push.services.mozilla.com","push.services.mozilla.com","web.push.apple.com"];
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
  if(action==="push_config"){
   const {data:keys,error}=await db.rpc("pi_engine_get_vapid_keys");
   if(error)throw error;
   const record=Array.isArray(keys)?keys[0]:keys;
   if(!record?.public_key)return reply({enabled:false,error:"Push non configurato."},503);
   return reply({enabled:true,public_key:record.public_key});
  }
  if(action==="push_setup"){
   const supplied=req.headers.get("x-engine-secret")??"";
   const {data:expected,error:secretError}=await db.rpc("pi_engine_get_worker_secret");
   if(secretError||typeof expected!=="string"||!safeEqual(supplied,expected))return reply({error:"Non autorizzato."},401);
   const {data:existing,error:existingError}=await db.rpc("pi_engine_get_vapid_keys");
   if(existingError)throw existingError;
   const current=Array.isArray(existing)?existing[0]:existing;
   if(current?.public_key&&current?.private_key)return reply({configured:true,public_key:current.public_key});
   const pair=await crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},true,["sign","verify"]);
   const publicJwk=await crypto.subtle.exportKey("jwk",pair.publicKey);
   const privateJwk=await crypto.subtle.exportKey("jwk",pair.privateKey);
   if(!publicJwk.x||!publicJwk.y||!privateJwk.d)throw new Error("vapid_key_generation_failed");
   const publicKey=b64url(new Uint8Array([4,...fromB64url(publicJwk.x),...fromB64url(publicJwk.y)]));
   const {data:stored,error:storeError}=await db.rpc("pi_engine_store_vapid_keys",{p_public_key:publicKey,p_private_key:privateJwk.d});
   if(storeError)throw storeError;
   if(!stored){
    const {data:keys,error}=await db.rpc("pi_engine_get_vapid_keys");
    if(error)throw error;
    const record=Array.isArray(keys)?keys[0]:keys;
    return reply({configured:true,public_key:record?.public_key});
   }
   return reply({configured:true,public_key:publicKey});
  }
  if(action==="create"){
   const q=body.query&&typeof body.query==="object"&&!Array.isArray(body.query)?body.query as Record<string,unknown>:{};
   const product=String(q.product??"").trim().slice(0,80),city=String(q.city??"").trim().slice(0,60);
   const brand=String(q.brand??"").trim().slice(0,80),model=String(q.model??"").trim().slice(0,100);
   const gtin=String(q.gtin??"").replace(/[^0-9]/g,""),mpn=String(q.mpn??"").trim().slice(0,80);
   const target=Number(q.target_price),type=String(body.monitor_type??"price");
   if(!["offer","price"].includes(type))return reply({error:"Il monitoraggio appuntamenti richiede una fonte con disponibilità autorizzate e non è ancora attivabile."},409);
   if(product.length<2||!Number.isFinite(target)||target<=0||target>1000000)return reply({error:"Inserisci un prodotto e un prezzo obiettivo valido."},400);
   if(gtin&&!validGtin(gtin))return reply({error:"Il codice EAN/GTIN non è valido: controlla le cifre e il codice di controllo."},400);
   if(mpn&&!brand)return reply({error:"Per usare il codice MPN devi indicare anche la marca."},400);
   const ipHash=await sha(ip+url),accessToken=token(),hash=await sha(accessToken);
   const interval=Math.max(60,Math.min(1440,Number(body.interval_minutes)||60));
   if(!gtin&&!mpn){
    const {count,error:countError}=await db.from("pi_engine_monitors").select("id",{count:"exact",head:true}).eq("ip_hash",ipHash).eq("status","active");
    if(countError)throw countError;
    if((count??0)>=5)return reply({error:"Hai già raggiunto il limite di 5 monitoraggi attivi per questo indirizzo. Elimina o metti in pausa un monitoraggio per crearne un altro."},429);
    const {data,error}=await db.from("pi_engine_monitors").insert({access_token_hash:hash,ip_hash:ipHash,monitor_type:type,query:{product,city,target_price:target},interval_minutes:interval,next_check_at:new Date().toISOString(),expires_at:new Date(Date.now()+365*86400000).toISOString()}).select("id,monitor_type,query,status,interval_minutes,created_at").single();
    if(error)throw error;
    return reply({monitor:data,access_token:accessToken});
   }
   const normalized=product.normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\\s+/g," ");
   if(normalized.length<2)return reply({error:"Inserisci un nome prodotto riconoscibile."},400);
   const allowedCategories=["computers","components","phones","tv_audio","home_appliances","furniture","sofas","home","other"];
   const requestedCategory=String(q.category??"other");
   const category=allowedCategories.includes(requestedCategory)?requestedCategory:"other";
   const minimumDrop=q.minimum_drop_percent==null?null:Number(q.minimum_drop_percent);
   if(minimumDrop!==null&&(!Number.isFinite(minimumDrop)||minimumDrop<=0||minimumDrop>=100))return reply({error:"La soglia di ribasso deve essere tra 0 e 100 percento."},400);
   const conditionScope=String(q.condition_scope??"new");
   if(!["new","new_refurbished","all"].includes(conditionScope))return reply({error:"Condizione prodotto non valida."},400);
   const pQuery={product,city,brand:brand||null,model:model||null,gtin:gtin||null,mpn:mpn||null,category,normalized_title:normalized,target_price_minor:Math.round(target*100),minimum_drop_percent:minimumDrop,condition_scope:conditionScope};
   const {data,error}=await db.rpc("pi_product_create_watch",{p_query:pQuery,p_ip_hash:ipHash,p_access_token_hash:hash,p_interval_minutes:interval,p_expires_at:new Date(Date.now()+365*86400000).toISOString()});
   if(error){
    const reason=String(error.message??"");
    if(reason.includes("monitor_limit_reached"))return reply({error:"Hai già raggiunto il limite di 5 monitoraggi attivi per questo indirizzo. Elimina o metti in pausa un monitoraggio per crearne un altro."},429);
    if(reason.includes("invalid_gtin")||reason.includes("mpn_requires_brand")||reason.includes("invalid_target_price")||reason.includes("invalid_condition_scope")||reason.includes("product_identifier_conflict")||reason.includes("invalid_product_title"))return reply({error:"Il codice EAN/GTIN o MPN non corrisponde al prodotto indicato. Controlla marca, modello e codice."},400);
    throw error;
   }
   return reply({monitor:data.monitor,product_id:data.product_id,access_token:accessToken});
  }
  const accessToken=String(body.access_token??"");if(accessToken.length!==64||!/^[a-f0-9]+$/i.test(accessToken))return reply({error:"Codice di accesso non valido."},401);
  const hash=await sha(accessToken),{data:monitor,error}=await db.from("pi_engine_monitors").select("id,monitor_type,query,status,interval_minutes,created_at,ip_hash").eq("access_token_hash",hash).maybeSingle();
  if(error)throw error;if(!monitor)return reply({error:"Monitoraggio non trovato."},404);
  if(action==="push_status"){
   const {count,error:countError}=await db.from("pi_engine_push_subscriptions").select("id",{count:"exact",head:true}).eq("monitor_id",monitor.id);
   if(countError)throw countError;
   return reply({enabled:(count??0)>0,subscriptions:count??0});
  }
  if(action==="push_subscribe"){
   const subscription=body.subscription&&typeof body.subscription==="object"&&!Array.isArray(body.subscription)?body.subscription as Record<string,unknown>:{};
   const endpoint=String(subscription.endpoint??"");
   const keys=subscription.keys&&typeof subscription.keys==="object"&&!Array.isArray(subscription.keys)?subscription.keys as Record<string,unknown>:{};
   const p256dh=String(keys.p256dh??""),auth=String(keys.auth??"");
   let parsed:URL;try{parsed=new URL(endpoint);}catch{return reply({error:"Endpoint push non valido."},400);}
   if(parsed.protocol!=="https:"||endpoint.length>2048||!allowedPushHosts.some(host=>parsed.hostname===host||parsed.hostname.endsWith("."+host)))return reply({error:"Provider push non supportato."},400);
   if(!/^[A-Za-z0-9_-]{80,100}$/.test(p256dh)||!/^[A-Za-z0-9_-]{20,30}$/.test(auth))return reply({error:"Chiavi push non valide."},400);
   const endpointHash=await sha(endpoint);
   const {count:subscriptionCount,error:subscriptionCountError}=await db.from("pi_engine_push_subscriptions").select("id",{count:"exact",head:true}).eq("monitor_id",monitor.id);
   if(subscriptionCountError)throw subscriptionCountError;
   const {data:existingSubscription,error:existingSubscriptionError}=await db.from("pi_engine_push_subscriptions").select("id").eq("monitor_id",monitor.id).eq("endpoint_hash",endpointHash).maybeSingle();
   if(existingSubscriptionError)throw existingSubscriptionError;
   if(!existingSubscription&&(subscriptionCount??0)>=5)return reply({error:"Puoi collegare al massimo 5 dispositivi per monitoraggio."},429);
   const {error:upsertError}=await db.from("pi_engine_push_subscriptions").upsert({monitor_id:monitor.id,endpoint,endpoint_hash:endpointHash,p256dh,auth,updated_at:new Date().toISOString()},{onConflict:"monitor_id,endpoint_hash"});
   if(upsertError)throw upsertError;
   return reply({subscribed:true});
  }
  if(action==="push_unsubscribe"){
   const endpoint=String(body.endpoint??"");
   let parsed:URL;try{parsed=new URL(endpoint);}catch{return reply({error:"Endpoint push non valido."},400);}
   if(parsed.protocol!=="https:"||endpoint.length>2048)return reply({error:"Endpoint push non valido."},400);
   const endpointHash=await sha(endpoint);
   const {data:subscriptions,error:subscriptionsError}=await db.from("pi_engine_push_subscriptions").select("id").eq("monitor_id",monitor.id).eq("endpoint_hash",endpointHash);
   if(subscriptionsError)throw subscriptionsError;
   const subscriptionIds=(subscriptions??[]).map((x:any)=>x.id);
   let affectedNotifications:string[]=[];
   if(subscriptionIds.length){
    const {data:deliveries,error:deliveryError}=await db.from("pi_engine_push_deliveries").select("notification_id").in("subscription_id",subscriptionIds).eq("status","queued");
    if(deliveryError)throw deliveryError;
    affectedNotifications=[...new Set((deliveries??[]).map((x:any)=>x.notification_id))];
   }
   const {error:deleteError}=await db.from("pi_engine_push_subscriptions").delete().eq("monitor_id",monitor.id).eq("endpoint_hash",endpointHash);
   if(deleteError)throw deleteError;
   for(const notificationId of affectedNotifications){
    const {data:remaining,error:remainingError}=await db.from("pi_engine_push_deliveries").select("status").eq("notification_id",notificationId);
    if(remainingError)throw remainingError;
    const states=(remaining??[]).map((x:any)=>x.status);
    const status=states.includes("queued")?"queued":states.includes("sent")?"sent":states.length?"failed":"suppressed";
    await db.from("pi_engine_notifications").update({status,sent_at:status==="sent"?new Date().toISOString():null,error_code:status==="suppressed"?"user_unsubscribed":null}).eq("id",notificationId);
   }
   const {count,error:countError}=await db.from("pi_engine_push_subscriptions").select("id",{count:"exact",head:true}).eq("endpoint_hash",endpointHash);
   if(countError)throw countError;
   return reply({unsubscribed:true,still_used:(count??0)>0});
  }
  if(action==="product_data"){
   const productId=String(monitor.query?.product_id??"");
   if(!productId)return reply({error:"Questo monitoraggio non è un monitoraggio prodotto."},409);
   const [{data:product,error:productError},{data:offers,error:offersError},{data:history,error:historyError},{data:events,error:eventError}]=await Promise.all([
    db.from("pi_products").select("id,title,brand,model,category").eq("id",productId).maybeSingle(),
    db.from("pi_product_offers").select("id,merchant_name,offer_title,condition,price_minor,shipping_minor,shipping_known,list_price_minor,currency,availability,product_url,affiliate_url,observed_at").eq("product_id",productId).eq("is_active",true).order("price_minor",{ascending:true}).limit(50),
    db.from("pi_product_price_history").select("id,offer_id,observed_at,price_minor,shipping_minor,shipping_known,list_price_minor,currency,condition,offer:pi_product_offers(merchant_name)").eq("product_id",productId).order("observed_at",{ascending:true}).limit(500),
    db.from("pi_engine_events").select("id,title,message,payload,created_at,read_at").eq("monitor_id",monitor.id).order("created_at",{ascending:false}).limit(50)
   ]);
   if(productError||offersError||historyError||eventError)throw productError??offersError??historyError??eventError;
   return reply({monitor,product,offers:offers??[],history:history??[],events:events??[]});
  }
  if(action==="events"){
   const {data:events,error:eventError}=await db.from("pi_engine_events").select("id,title,message,payload,created_at,read_at").eq("monitor_id",monitor.id).order("created_at",{ascending:false}).limit(50);
   if(eventError)throw eventError;return reply({monitor,events:events??[]});
  }
  if(action==="delete"){
   const productId=String(monitor.query?.product_id??"");
   const {error:deleteError}=await db.from("pi_engine_monitors").delete().eq("id",monitor.id);
   if(deleteError)throw deleteError;
   if(productId){
    const {data:remaining,error:remainingError}=await db.from("pi_product_watch_rules").select("monitor:pi_engine_monitors!inner(status)").eq("product_id",productId);
    if(remainingError)throw remainingError;
    const active=(remaining??[]).some((row:any)=>{const m=Array.isArray(row.monitor)?row.monitor[0]:row.monitor;return m?.status==="active";});
    if(!(remaining??[]).length){
     const {error:scheduleDeleteError}=await db.from("pi_product_refresh_schedule").delete().eq("product_id",productId);
     if(scheduleDeleteError)throw scheduleDeleteError;
    }else{
     const {error:scheduleStateError}=await db.from("pi_product_refresh_schedule").update({status:active?"active":"paused",updated_at:new Date().toISOString()}).eq("product_id",productId);
     if(scheduleStateError)throw scheduleStateError;
    }
   }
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
   if(updateError)throw updateError;
   const productId=String(monitor.query?.product_id??"");
   if(productId){
    const {data:watchRows,error:watchError}=await db.from("pi_product_watch_rules").select("monitor:pi_engine_monitors!inner(status)").eq("product_id",productId);
    if(watchError)throw watchError;
    const hasActive=(watchRows??[]).some((row:any)=>{const m=Array.isArray(row.monitor)?row.monitor[0]:row.monitor;return m?.status==="active";});
    if(hasActive){
     const {data:sources,error:sourcesError}=await db.from("pi_engine_sources").select("id,interval_minutes").eq("category","price_watch").eq("enabled",true).eq("permission_status","approved_limited").in("connector",["ebay_browse"]);
     if(sourcesError)throw sourcesError;
     const schedules=(sources??[]).map((source:any)=>({product_id:productId,source_id:source.id,interval_minutes:Math.max(360,Number(source.interval_minutes)||360),status:"active",updated_at:new Date().toISOString()}));
     if(schedules.length){
      const {error:scheduleError}=await db.from("pi_product_refresh_schedule").upsert(schedules,{onConflict:"product_id,source_id"});
      if(scheduleError)throw scheduleError;
     }
    }else{
     const {error:scheduleError}=await db.from("pi_product_refresh_schedule").update({status:"paused",updated_at:new Date().toISOString()}).eq("product_id",productId);
     if(scheduleError)throw scheduleError;
    }
   }
   return reply({monitor:data});
  }
  return reply({error:"Azione non riconosciuta."},400);
 }catch(e){console.error("portale-engine-api",e);return reply({error:"Servizio temporaneamente non disponibile."},503);}
});