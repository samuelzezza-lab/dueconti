import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const timedFetch:typeof fetch=(input,init={})=>fetch(input,{...init,signal:AbortSignal.timeout(12000)});
function safeEqual(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}

Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)return json({error:"Backend unavailable"},503);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:timedFetch}});
 const supplied=req.headers.get("x-engine-secret")??"";
 const {data:expected,error:secretError}=await db.rpc("pi_engine_get_worker_secret");
 if(secretError||typeof expected!=="string"||!safeEqual(supplied,expected))return json({error:"Unauthorized"},401);
 try{
  const {data:jobs,error:queueError}=await db.rpc("pi_product_read_alert_jobs",{p_limit:20});
  if(queueError)throw queueError;
  let processed=0,alerts=0,pushDeliveries=0,skipped=0,archived=0,failed=0;
  for(const job of (jobs??[]) as any[]){
   const msgId=Number(job.msg_id),readCount=Number(job.read_ct)||1;
   try{
    const offerId=String(job.message?.offer_id??"");
    if(!/^[0-9a-f-]{36}$/i.test(offerId)){
     await db.rpc("pi_product_archive_alert_job",{p_msg_id:msgId});archived++;continue;
    }
    const {data:result,error}=await db.rpc("pi_product_dispatch_alert_for_offer",{p_offer_id:offerId});
    if(error)throw error;
    alerts+=Number(result?.events)||0;
    pushDeliveries+=Number(result?.push_deliveries)||0;
    if(!(Number(result?.events)||0))skipped++;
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
  return json({status:"ok",read:(jobs??[]).length,processed,alerts,pushDeliveries,skipped,archived,failed});
 }catch(error){
  console.error("pi-product-alert-worker",error);
  return json({error:"alert_worker_failed"},500);
 }
});
