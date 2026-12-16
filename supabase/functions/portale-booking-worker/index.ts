import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
function equal(a:string,b:string){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!url||!key)return json({error:"Backend unavailable"},503);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:expected,error:secretError}=await db.rpc("booking_get_worker_secret");
 const supplied=req.headers.get("x-booking-worker-secret")??"";
 if(secretError||typeof expected!=="string"||!equal(supplied,expected))return json({error:"Unauthorized"},401);
 const {data:messages,error}=await db.rpc("booking_dequeue_job");
 if(error)return json({error:"Queue unavailable"},503);
 const batch=Array.isArray(messages)?messages:messages?[messages]:[];
 const results=[];
 for(const item of batch.slice(0,25)){
  const jobId=String(item.job_id??"");const messageId=Number(item.message_id);
  if(!/^[0-9a-f-]{36}$/i.test(jobId)||!Number.isSafeInteger(messageId))continue;
  const {data:job,error:jobError}=await db.from("booking_jobs").select("job_id,connector_key,category,status,expires_at").eq("job_id",jobId).maybeSingle();
  if(jobError||!job){await db.rpc("booking_fail_job",{p_job_id:jobId,p_message_id:messageId,p_failure_code:"job_not_found"});results.push({job_id:jobId,status:"FAILED"});continue;}
  if(job.status!=="QUEUED"||Date.parse(job.expires_at)<=Date.now()){await db.rpc("booking_fail_job",{p_job_id:jobId,p_message_id:messageId,p_failure_code:"job_expired_or_invalid"});results.push({job_id:jobId,status:"EXPIRED"});continue;}
  const {data:connector,error:connectorError}=await db.from("booking_connector_registry").select("enabled,approval_status,adapter_kind,allowed_domains").eq("connector_key",job.connector_key).maybeSingle();
  if(connectorError||!connector||!connector.enabled||connector.approval_status!=="approved"){
   await db.rpc("booking_fail_job",{p_job_id:jobId,p_message_id:messageId,p_failure_code:"connector_not_approved"});results.push({job_id:jobId,status:"FAILED",reason:"connector_not_approved"});continue;
  }
  // No connector is allowed to run until a dedicated, reviewed adapter is shipped.
  // Never attempt generic browser automation, bypass CAPTCHA/MFA, or guess provider endpoints.
  await db.rpc("booking_fail_job",{p_job_id:jobId,p_message_id:messageId,p_failure_code:"adapter_not_implemented"});
  results.push({job_id:jobId,status:"FAILED",reason:"adapter_not_implemented"});
 }
 return json({processed:results.length,results});
});