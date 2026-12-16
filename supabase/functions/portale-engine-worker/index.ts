import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
async function sha(value:string){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");}
const timedFetch:typeof fetch=(input,init={})=>fetch(input,{...init,signal:AbortSignal.timeout(15000)});
function safeEqual(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!url||!key)return json({error:"Backend unavailable"},503);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:timedFetch}});
 const supplied=req.headers.get("x-engine-secret")??"";
 const {data:expected,error:secretError}=await db.rpc("pi_engine_get_worker_secret");
 if(secretError||typeof expected!=="string"||!safeEqual(supplied,expected))return json({error:"Unauthorized"},401);
 const started=new Date().toISOString();
 try{
  const {data:source,error:sourceError}=await db.from("pi_engine_sources").select("id,base_url,interval_minutes,enabled,permission_status").eq("source_key","prezzi-in-vista-offers").single();
  if(sourceError||!source||!source.enabled||source.permission_status!=="approved_limited")return json({status:"source_disabled"},409);
  const {data:monitors,error:claimError}=await db.rpc("pi_engine_claim_due_monitors",{p_limit:30});if(claimError)throw claimError;
  const due=(monitors??[]).filter((m:any)=>["offer","price"].includes(m.monitor_type)),results=[];let anyError=false;
  for(const monitor of due){
   const run=await db.from("pi_engine_runs").insert({source_id:source.id,monitor_id:monitor.id,status:"running"}).select("id").single(),runId=run.data?.id;
   let fetched=0,inserted=0,eventCount=0,errorCode:string|null=null;
   try{
    const q=monitor.query??{},product=String(q.product??"").trim().slice(0,80),city=String(q.city??"").trim().slice(0,60),target=Number(q.target_price);
    if(product.length<2||!Number.isFinite(target)||target<=0)throw new Error("invalid_monitor_query");
    const params=new URLSearchParams({query:product,limit:"25",sort:"relevance"});if(city)params.set("city",city);
    const endpoint=new URL(source.base_url);endpoint.search=params.toString();if(endpoint.hostname!=="www.prezzinvista.it"||endpoint.protocol!=="https:")throw new Error("source_host_not_allowed");
    const response=await fetch(endpoint.toString(),{headers:{Accept:"application/json","User-Agent":"PortaleItalia/1.0 (+https://prezzospesa.it)"},signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw new Error("offers_http_"+response.status);
    const body=await response.json(),offers=Array.isArray(body?.offers)?body.offers:[];fetched=offers.length;
    const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
    const normalizedQuery=normalize(product),requestedTokens=normalizedQuery.split(" ").filter((part:string)=>part.length>=2);
    const rankedOffers=offers.map((offer:any,index:number)=>{
     const name=typeof offer?.name==="string"?offer.name.trim().slice(0,180):"",normalizedName=normalize(name),words=normalizedName.split(" ");
     const positions=requestedTokens.map((part:string)=>words.indexOf(part));
     if(!name||!requestedTokens.length||positions.some((position:number)=>position<0)||(positions[0]??99)>1)return {offer,index,score:0};
     const first=positions[0]??99,spread=Math.max(...positions)-Math.min(...positions);
     const score=normalizedName===normalizedQuery?1200:normalizedName.startsWith(normalizedQuery)?1000:normalizedName.includes(normalizedQuery)?900-first:600-first*20-spread*5;
     return {offer,index,score};
    }).filter((item:any)=>item.score>0).sort((a:any,b:any)=>b.score-a.score||a.index-b.index);
    for(const ranked of rankedOffers.slice(0,10)){
     const offer=ranked.offer;
     const name=typeof offer?.name==="string"?offer.name.trim().slice(0,180):"",price=Number(offer?.price_eur),href=typeof offer?.url==="string"?offer.url:"";
     let parsed:URL;try{parsed=new URL(href);}catch{continue;}if(!name||!Number.isFinite(price)||price<=0||parsed.protocol!=="https:")continue;
     const validUntil=typeof offer.valid_until==="string"&&!Number.isNaN(Date.parse(offer.valid_until))?new Date(offer.valid_until).toISOString():null;if(validUntil&&Date.parse(validUntil)<Date.now())continue;
     const payload={name,price_eur:price,previous_price_eur:Number.isFinite(Number(offer.previous_price_eur))?Number(offer.previous_price_eur):null,discount_percent:Number.isFinite(Number(offer.discount_percent))?Number(offer.discount_percent):null,store:String(offer.store??"").slice(0,120),city,valid_until:validUntil,size:offer.size??null,unit_price_eur:offer.unit_price_eur??null,unit_price_per:offer.unit_price_per??null,conditions:offer.conditions??null,official_flyer_url:offer.official_flyer_url??null};
     const checksum=await sha(JSON.stringify({href,price,validUntil,payload})),externalKey=await sha(href);
     const observationRow={source_id:source.id,observation_type:"offer",external_key:externalKey,title:name,payload,source_url:href,observed_at:new Date().toISOString(),valid_until:validUntil,verification_status:"verified",checksum};
     const {data:obs,error:obsError}=await db.from("pi_engine_observations").upsert(observationRow,{onConflict:"source_id,external_key,checksum",ignoreDuplicates:true}).select("id").maybeSingle();
     if(obsError)throw obsError;
     let observationId=obs?.id??null;
     if(!observationId){
      const {data:existingObservation,error:existingObservationError}=await db.from("pi_engine_observations").select("id").eq("source_id",source.id).eq("external_key",externalKey).eq("checksum",checksum).maybeSingle();
      if(existingObservationError)throw existingObservationError;
      observationId=existingObservation?.id??null;
     }
     if(observationId){if(obs?.id)inserted++;
      if(price<=target){
       const eventKey=await sha(externalKey+":"+price+":"+(validUntil??""));
       const eventRow={monitor_id:monitor.id,observation_id:observationId,event_key:eventKey,title:"Prezzo obiettivo raggiunto",message:name+" è disponibile a "+new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(price)+(city?" a "+city:"")+".",payload:{price_eur:price,target_price:target,store:payload.store,url:href,valid_until:validUntil,source:"Prezzi in Vista"}};
       const {data:event,error:eventError}=await db.from("pi_engine_events").upsert(eventRow,{onConflict:"monitor_id,event_key",ignoreDuplicates:true}).select("id").maybeSingle();
       if(eventError)throw eventError;if(event?.id){
        eventCount++;
        await db.from("pi_engine_notifications").upsert({event_id:event.id,channel:"in_app",status:"queued"},{onConflict:"event_id,channel",ignoreDuplicates:true});
        const {data:subscriptions,error:subscriptionError}=await db.from("pi_engine_push_subscriptions").select("id").eq("monitor_id",monitor.id).limit(10);
        if(subscriptionError)throw subscriptionError;
        if(subscriptions?.length){
         const {data:notification,error:notificationError}=await db.from("pi_engine_notifications").upsert({event_id:event.id,channel:"push",status:"queued"},{onConflict:"event_id,channel",ignoreDuplicates:true}).select("id").single();
         if(notificationError)throw notificationError;
         if(notification?.id){
          const deliveries=subscriptions.map((sub:any)=>({notification_id:notification.id,subscription_id:sub.id,status:"queued"}));
          const {error:deliveryError}=await db.from("pi_engine_push_deliveries").upsert(deliveries,{onConflict:"notification_id,subscription_id",ignoreDuplicates:true});
          if(deliveryError)throw deliveryError;
         }
        }
       }
      }
     }
    }
   }catch(e){errorCode=e instanceof Error?e.message:"source_error";anyError=true;}
   if(runId)await db.from("pi_engine_runs").update({status:errorCode?"failed":"succeeded",completed_at:new Date().toISOString(),fetched_count:fetched,inserted_count:inserted,error_code:errorCode}).eq("id",runId);
   const monitorUpdate:Record<string,unknown>={last_checked_at:new Date().toISOString(),updated_at:new Date().toISOString()};
   if(errorCode)monitorUpdate.next_check_at=new Date(Date.now()+15*60000).toISOString();
   await db.from("pi_engine_monitors").update(monitorUpdate).eq("id",monitor.id);
   results.push({monitor_id:monitor.id,fetched,inserted,events:eventCount,error:errorCode});
  }
  await db.from("pi_engine_sources").update({last_checked_at:new Date().toISOString(),next_check_at:new Date(Date.now()+source.interval_minutes*60000).toISOString(),last_status:anyError?"partial":"succeeded",last_error_code:anyError?"monitor_check_failed":null}).eq("id",source.id);
  return json({status:"ok",processed:due.length,results,started_at:started});
 }catch(e){console.error("portale-engine-worker",e);return json({error:"worker_failed"},500);}
});