import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const origins=new Set(["https://prezzospesa.it","https://www.prezzospesa.it"]);
const cors=(origin:string|null)=>({...origin&&origins.has(origin)?{"Access-Control-Allow-Origin":origin}:{}, "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"});
const json=(body:unknown,status=200,origin:string|null=null)=>new Response(JSON.stringify(body),{status,headers:{...cors(origin),"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
Deno.serve(async req=>{
 const origin=req.headers.get("origin");const reply=(body:unknown,status=200)=>json(body,status,origin);
 if(origin&&!origins.has(origin))return reply({error:"Origine non autorizzata."},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors(origin)});
 if(req.method!=="POST")return reply({error:"Metodo non consentito."},405);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");if(!url||!key)return reply({error:"Servizio non configurato."},503);
 const auth=req.headers.get("authorization")??"";if(!auth.startsWith("Bearer "))return reply({error:"Accedi per continuare."},401);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:user,error:userError}=await db.auth.getUser(auth.slice(7));if(userError||!user.user)return reply({error:"Sessione non valida."},401);
 let body:Record<string,unknown>;try{const raw=await req.text();if(new TextEncoder().encode(raw).byteLength>3000)return reply({error:"Richiesta troppo grande."},413);body=JSON.parse(raw);if(!body||typeof body!=="object"||Array.isArray(body))throw new Error("invalid");}catch{return reply({error:"Richiesta non valida."},400);}
 const jobId=String(body.job_id??""),accessToken=String(body.access_token??"");
 if(!/^[0-9a-f-]{36}$/i.test(jobId)||!/^[a-f0-9]{64}$/.test(accessToken))return reply({error:"Identificativo o token non validi."},400);
 if(body.action==="status"){
  const {data,error}=await db.rpc("booking_get_job_status",{p_job_id:jobId,p_access_token:accessToken});
  if(error)return reply({error:"Stato non disponibile."},503);if(!data)return reply({error:"Richiesta non trovata o scaduta."},404);
  return reply({job:data});
 }
 if(body.action==="consume_receipt"){
  const {data,error}=await db.rpc("booking_consume_receipt",{p_job_id:jobId,p_access_token:accessToken});
  if(error||!data)return reply({error:"Ricevuta non disponibile, già consultata o scaduta."},404);
  return reply({receipt:data,consumed:true});
 }
 return reply({error:"Azione non supportata."},400);
});