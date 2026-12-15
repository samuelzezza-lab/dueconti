import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const timedFetch:typeof fetch=(input,init={})=>fetch(input,{...init,signal:AbortSignal.timeout(12000)});
function safeEqual(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
const euro=(minor:number)=>new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(minor/100);

Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)return json({error:"Backend unavailable"},503);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:timedFetch}});
 const supplied=req.headers.get("x-engine-secret")??"";
 const {data:expected,error:secretError}=await db.rpc("pi_engine_get_worker_secret");
 if(secretError||typeof expected!=="string"||!safeEqual(supplied,expected))return json({error:"Unauthorized"},401);
 try{
  const {data:jobs,error:queueError}=await db.rpc("pi_product_read_alert_jobs",{p_limit:50});
  if(queueError)throw queueError;
  let processed=0,alerts=0,skipped=0,archived=0,failed=0;
  for(const job of (jobs??[]) as any[]){
   const msgId=Number(job.msg_id),readCount=Number(job.read_ct)||1;
   try{
    const offerId=String(job.message?.offer_id??"");
    if(!/^[0-9a-f-]{36}$/i.test(offerId)){
     await db.rpc("pi_product_archive_alert_job",{p_msg_id:msgId});archived++;continue;
    }
    const {data:offer,error:offerError}=await db.from("pi_product_offers")
     .select("id,product_id,source_id,merchant_name,offer_title,condition,price_minor,shipping_minor,shipping_known,currency,product_url,affiliate_url,availability,observed_at,is_active,product:pi_products(title),source:pi_engine_sources(name)")
     .eq("id",offerId).maybeSingle();
    if(offerError)throw offerError;
    if(!offer||!offer.is_active||offer.availability==="out_of_stock"){
     await db.rpc("pi_product_delete_alert_job",{p_msg_id:msgId});skipped++;continue;
    }
    const {data:history,error:historyError}=await db.from("pi_product_price_history")
     .select("id,price_minor,shipping_minor,shipping_known,observed_at")
     .eq("offer_id",offerId).order("observed_at",{ascending:false}).order("id",{ascending:false}).limit(2);
    if(historyError)throw historyError;
    const latest=history?.[0];
    const previous=history?.[1];
    if(!latest){await db.rpc("pi_product_delete_alert_job",{p_msg_id:msgId});skipped++;continue;}
    const shippingKnown=latest.shipping_known!==false;
    const currentTotal=Number(latest.price_minor)+(shippingKnown?Number(latest.shipping_minor??0):0);
    const previousShippingKnown=previous?.shipping_known!==false;
    const previousTotal=previous?Number(previous.price_minor)+(previousShippingKnown?Number(previous.shipping_minor??0):0):null;
    const dropPercent=previousTotal&&previousTotal>currentTotal?((previousTotal-currentTotal)/previousTotal)*100:0;
    const {data:rules,error:rulesError}=await db.from("pi_product_watch_rules")
     .select("id,monitor_id,target_price_minor,minimum_drop_percent,condition_scope,cooldown_minutes,last_alerted_at,last_alerted_price_minor,monitor:pi_engine_monitors!inner(status)")
     .eq("product_id",offer.product_id);
    if(rulesError)throw rulesError;
    const product=Array.isArray(offer.product)?offer.product[0]:offer.product;
    const source=Array.isArray(offer.source)?offer.source[0]:offer.source;
    for(const rule of (rules??[]) as any[]){
     const monitor=Array.isArray(rule.monitor)?rule.monitor[0]:rule.monitor;
     if(!monitor||monitor.status!=="active")continue;
     const scope=String(rule.condition_scope??"new");
     if(scope==="new"&&offer.condition!=="new")continue;
     if(scope==="new_refurbished"&&!["new","refurbished"].includes(offer.condition))continue;
     const target=rule.target_price_minor==null?null:Number(rule.target_price_minor);
     const targetHit=shippingKnown&&target!==null&&currentTotal<=target;
     const dropThreshold=rule.minimum_drop_percent==null?null:Number(rule.minimum_drop_percent);
     const dropHit=dropThreshold!==null&&dropPercent>=dropThreshold;
     if(!targetHit&&!dropHit)continue;
     const lastAlertedAt=rule.last_alerted_at?Date.parse(rule.last_alerted_at):0;
     const cooldown=Math.max(15,Number(rule.cooldown_minutes)||1440)*60000;
     if(lastAlertedAt&&Date.now()-lastAlertedAt<cooldown)continue;
     if(Number(rule.last_alerted_price_minor)===currentTotal)continue;
     const historyId=String(latest.id);
     const eventKey="product-price:"+offer.id+":"+historyId;
     const productName=String(product?.title??offer.offer_title).slice(0,180);
     const merchant=String(offer.merchant_name??"negozio").slice(0,120);
     const title=targetHit?"Prezzo obiettivo raggiunto":"Nuovo ribasso di prezzo";
     const message=productName+" — "+euro(currentTotal)+" da "+merchant+(targetHit?" (sotto il tuo prezzo obiettivo).":" (ribasso del "+dropPercent.toFixed(1)+"%).")+(shippingKnown?"":" Spedizione da verificare.");
     const eventPayload={
      type:"product_price_drop",product_id:offer.product_id,offer_id:offer.id,
      price_minor:Number(offer.price_minor),shipping_minor:Number(offer.shipping_minor??0),total_minor:currentTotal,
      previous_total_minor:previousTotal,target_price_minor:target,shipping_known:shippingKnown,drop_percent:Number(dropPercent.toFixed(2)),
      currency:offer.currency,merchant,condition:offer.condition,
      url:offer.affiliate_url??offer.product_url,source:String(source?.name??"Fonte partner"),
      observed_at:offer.observed_at
     };
     const {data:event,error:eventError}=await db.from("pi_engine_events")
      .upsert({monitor_id:rule.monitor_id,event_key:title+":"+eventKey,title,message,payload:eventPayload},{onConflict:"monitor_id,event_key",ignoreDuplicates:true})
      .select("id").maybeSingle();
     if(eventError)throw eventError;
     if(!event?.id)continue;
     const {error:inAppError}=await db.from("pi_engine_notifications")
      .upsert({event_id:event.id,channel:"in_app",status:"queued"},{onConflict:"event_id,channel",ignoreDuplicates:true});
     if(inAppError)throw inAppError;
     const {data:subscriptions,error:subscriptionsError}=await db.from("pi_engine_push_subscriptions")
      .select("id").eq("monitor_id",rule.monitor_id).limit(5);
     if(subscriptionsError)throw subscriptionsError;
     if(subscriptions?.length){
      const {data:notification,error:notificationError}=await db.from("pi_engine_notifications")
       .upsert({event_id:event.id,channel:"push",status:"queued"},{onConflict:"event_id,channel",ignoreDuplicates:true})
       .select("id").single();
      if(notificationError)throw notificationError;
      const deliveries=subscriptions.map((sub:any)=>({notification_id:notification.id,subscription_id:sub.id,status:"queued"}));
      const {error:deliveryError}=await db.from("pi_engine_push_deliveries")
       .upsert(deliveries,{onConflict:"notification_id,subscription_id",ignoreDuplicates:true});
      if(deliveryError)throw deliveryError;
     }
     const {error:updateRuleError}=await db.from("pi_product_watch_rules")
      .update({last_alerted_at:new Date().toISOString(),last_alerted_price_minor:currentTotal,updated_at:new Date().toISOString()})
      .eq("id",rule.id);
     if(updateRuleError)throw updateRuleError;
     alerts++;
    }
    const {error:deleteError}=await db.rpc("pi_product_delete_alert_job",{p_msg_id:msgId});
    if(deleteError)throw deleteError;
    processed++;
   }catch(error){
    failed++;
    console.warn("product_alert_job_failed",{msg_id:msgId,attempt:readCount,error:error instanceof Error?error.name:"unknown"});
    if(readCount>=8){
     const {error:archiveError}=await db.rpc("pi_product_archive_alert_job",{p_msg_id:msgId});
     if(!archiveError)archived++;
    }
   }
  }
  return json({status:"ok",read:(jobs??[]).length,processed,alerts,skipped,archived,failed});
 }catch(error){
  console.error("pi-product-alert-worker",error);
  return json({error:"alert_worker_failed"},500);
 }
});
