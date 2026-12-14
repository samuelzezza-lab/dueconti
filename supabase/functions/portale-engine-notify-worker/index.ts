import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
function safeEqual(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
const timedFetch:typeof fetch=(input,init={})=>fetch(input,{...init,signal:AbortSignal.timeout(12000)});

Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)return json({error:"Backend unavailable"},503);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:timedFetch}});
 const supplied=req.headers.get("x-engine-secret")??"";
 const {data:expected,error:secretError}=await db.rpc("pi_engine_get_worker_secret");
 if(secretError||typeof expected!=="string"||!safeEqual(supplied,expected))return json({error:"Unauthorized"},401);
 try{
  const {data:keyRows,error:keyError}=await db.rpc("pi_engine_get_vapid_keys");
  if(keyError)throw keyError;
  const keys=Array.isArray(keyRows)?keyRows[0]:keyRows;
  if(!keys?.public_key||!keys?.private_key)return json({error:"Push keys unavailable"},503);
  const {data:due,error:dueError}=await db.from("pi_engine_push_deliveries")
   .select("id,notification_id,subscription_id,attempts")
   .eq("status","queued").lte("next_attempt_at",new Date().toISOString())
   .order("next_attempt_at",{ascending:true}).limit(30);
  if(dueError)throw dueError;
  const touched=new Set<string>();let sent=0,failed=0,retried=0,removed=0;
  for(const delivery of due??[]){
   touched.add(delivery.notification_id);
   const [{data:subscription,error:subscriptionError},{data:notification,error:notificationError}]=await Promise.all([
    db.from("pi_engine_push_subscriptions").select("id,endpoint,p256dh,auth").eq("id",delivery.subscription_id).maybeSingle(),
    db.from("pi_engine_notifications").select("id,event_id").eq("id",delivery.notification_id).maybeSingle()
   ]);
   if(subscriptionError||notificationError)throw subscriptionError??notificationError;
   if(!subscription||!notification){
    await db.from("pi_engine_push_deliveries").update({status:"failed",error_code:"subscription_or_notification_missing",updated_at:new Date().toISOString()}).eq("id",delivery.id);
    failed++;continue;
   }
   const {data:event,error:eventError}=await db.from("pi_engine_events").select("id,title,message").eq("id",notification.event_id).maybeSingle();
   if(eventError)throw eventError;
   if(!event){
    await db.from("pi_engine_push_deliveries").update({status:"failed",error_code:"event_missing",updated_at:new Date().toISOString()}).eq("id",delivery.id);
    failed++;continue;
   }
   const payload=JSON.stringify({
    title:"Portale Italia — prezzo raggiunto",
    body:String(event.message??"Il prezzo che segui ha raggiunto il tuo obiettivo.").slice(0,180),
    icon:"/icon.svg",badge:"/icon.svg",tag:"pi-"+event.id,
    data:{url:"/#monitor"}
   });
   try{
    await webpush.sendNotification(
     {endpoint:subscription.endpoint,keys:{p256dh:subscription.p256dh,auth:subscription.auth}},
     payload,
     {TTL:3600,urgency:"normal",vapidDetails:{subject:"https://prezzospesa.it",publicKey:keys.public_key,privateKey:keys.private_key}}
    );
    await db.from("pi_engine_push_deliveries").update({status:"sent",attempts:delivery.attempts+1,sent_at:new Date().toISOString(),error_code:null,updated_at:new Date().toISOString()}).eq("id",delivery.id);
    sent++;
   }catch(error){
    const statusCode=Number((error as {statusCode?:number;status?:number})?.statusCode??(error as {status?:number})?.status??0);
    const errorName=error instanceof Error?error.name:"unknown";
    const safeDetail=String(error).replace(/https?:\\/\\/[^\\s]+/g,"[push-endpoint]").slice(0,140);
    console.warn("web_push_delivery_failed",{statusCode,errorName,detail:safeDetail});
    const attempts=delivery.attempts+1;
    if(statusCode===404||statusCode===410){
     await db.from("pi_engine_push_deliveries").update({status:"failed",attempts,error_code:"subscription_expired",updated_at:new Date().toISOString()}).eq("id",delivery.id);
     await db.from("pi_engine_push_subscriptions").delete().eq("id",subscription.id);
     removed++;failed++;
    }else if(attempts>=6||statusCode>=400&&statusCode<500&&statusCode!==408&&statusCode!==429){
     await db.from("pi_engine_push_deliveries").update({status:"failed",attempts,error_code:"push_http_"+statusCode,updated_at:new Date().toISOString()}).eq("id",delivery.id);
     failed++;
    }else{
     const delayMinutes=Math.min(60,2**attempts*2);
     await db.from("pi_engine_push_deliveries").update({status:"queued",attempts,next_attempt_at:new Date(Date.now()+delayMinutes*60000).toISOString(),error_code:statusCode?"push_http_"+statusCode:"push_network_"+errorName.toLowerCase().replace(/[^a-z0-9]+/g,"_"),updated_at:new Date().toISOString()}).eq("id",delivery.id);
     retried++;
    }
   }
  }
  for(const notificationId of touched){
   const {data:deliveries,error}=await db.from("pi_engine_push_deliveries").select("status").eq("notification_id",notificationId);
   if(error)throw error;
   const states=(deliveries??[]).map((x:any)=>x.status);
   const nextStatus=states.includes("queued")?"queued":states.includes("sent")?"sent":"failed";
   await db.from("pi_engine_notifications").update({status:nextStatus,sent_at:nextStatus==="sent"?new Date().toISOString():null,error_code:nextStatus==="failed"?"all_push_deliveries_failed":null}).eq("id",notificationId);
  }
  return json({status:"ok",processed:(due??[]).length,sent,failed,retried,removed});
 }catch(error){
  console.error("portale-engine-notify-worker",error);
  return json({error:"notification_worker_failed"},500);
 }
});
