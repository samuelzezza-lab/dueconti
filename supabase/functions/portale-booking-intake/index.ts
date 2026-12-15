import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
const allowedOrigins=new Set(["https://prezzospesa.it","https://www.prezzospesa.it"]);
const headers=(origin:string|null)=>({...origin&&allowedOrigins.has(origin)?{"Access-Control-Allow-Origin":origin}:{}, "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"});
const json=(body:unknown,status=200,origin:string|null=null)=>new Response(JSON.stringify(body),{status,headers:{...headers(origin),"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const validEmail=(s:string)=>s.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
Deno.serve(async req=>{
 const origin=req.headers.get("origin");const reply=(body:unknown,status=200)=>json(body,status,origin);
 if(origin&&!allowedOrigins.has(origin))return reply({error:"Origine non autorizzata."},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:headers(origin)});
 if(req.method!=="POST")return reply({error:"Metodo non consentito."},405);
 const url=Deno.env.get("SUPABASE_URL"),serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!serviceKey)return reply({error:"Servizio non configurato."},503);
 const auth=req.headers.get("authorization")??"";
 if(!auth.startsWith("Bearer "))return reply({error:"Accedi per avviare una richiesta di prenotazione."},401);
 const token=auth.slice(7);const db=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data:userData,error:userError}=await db.auth.getUser(token);
 if(userError||!userData.user)return reply({error:"Sessione non valida. Accedi nuovamente."},401);
 let body:Record<string,unknown>;
 try{const raw=await req.text();if(new TextEncoder().encode(raw).byteLength>12000)return reply({error:"Richiesta troppo grande."},413);body=JSON.parse(raw);if(!body||typeof body!=="object"||Array.isArray(body))throw new Error("invalid");}
 catch{return reply({error:"Richiesta non valida."},400);}
 const connectorKey=String(body.connector_key??"").trim(),category=String(body.category??"");
 if(!/^[a-z0-9][a-z0-9_-]{1,99}$/.test(connectorKey)||!["STANDARD","HEALTH"].includes(category))return reply({error:"Connettore o categoria non validi."},400);
 const {data:connector,error:connectorError}=await db.from("booking_connector_registry").select("connector_key,category,enabled,approval_status,adapter_kind,allowed_fields,required_fields").eq("connector_key",connectorKey).maybeSingle();
 if(connectorError)return reply({error:"Impossibile verificare il connettore."},503);
 if(!connector||!connector.enabled||connector.approval_status!=="approved")return reply({error:"Per questo servizio non è ancora disponibile un connettore di prenotazione autorizzato. Non abbiamo acquisito né conservato i dati inseriti."},409);
 if(connector.category!==category)return reply({error:"La categoria non corrisponde al connettore."},400);
 const mandate=body.mandate_accepted===true,healthConsent=body.health_consent===true;
 if(!mandate)return reply({error:"Devi confermare il mandato prima di procedere."},400);
 if(category==="HEALTH"&&!healthConsent)return reply({error:"Per questa procedura è richiesto un consenso esplicito valido al trattamento dei dati sanitari."},400);
 if(category==="STANDARD"&&healthConsent)return reply({error:"Consenso sanitario non pertinente."},400);
 const p=body.personal_data&&typeof body.personal_data==="object"&&!Array.isArray(body.personal_data)?body.personal_data as Record<string,unknown>:{};
 const allowedFields=Array.isArray(connector.allowed_fields)?connector.allowed_fields.filter((x:unknown)=>["first_name","last_name","email","phone","tax_code"].includes(String(x))):[];
 const requiredFields=Array.isArray(connector.required_fields)?connector.required_fields.map(String):[];
 const personal:Record<string,string>={};
 for(const field of allowedFields){const value=String(p[field]??"").trim();if(value)personal[field]=field==="tax_code"?value.toUpperCase():value;}
 if(requiredFields.some((field:string)=>!personal[field]))return reply({error:"Mancano alcuni dati richiesti da questo ente."},400);
 if(personal.first_name&&personal.first_name.length>80||personal.last_name&&personal.last_name.length>80||personal.email&& !validEmail(personal.email)||personal.phone&&personal.phone.length>32||personal.tax_code&&personal.tax_code.length>16)return reply({error:"Controlla i dati inseriti."},400);
 if(!Object.keys(personal).length)return reply({error:"Il connettore non richiede dati personali oppure non è configurato correttamente."},400);
 const ip=(req.headers.get("cf-connecting-ip")??req.headers.get("x-forwarded-for")?.split(",")[0]??"unknown").slice(0,100);
 const policyVersion=String(body.policy_version??"").slice(0,40);
 const mandateText=String(body.mandate_text??"").slice(0,2000);
 if(!policyVersion||mandateText.length<20)return reply({error:"Versione informativa o testo del mandato mancanti."},400);
 const {data,error}=await db.rpc("booking_create_job",{p_connector_key:connectorKey,p_category:category,p_ip:ip,p_policy_version:policyVersion,p_mandate_text:mandateText,p_mandate_accepted:mandate,p_health_consent:healthConsent,p_payload:personal});
 if(error){if(String(error.message).includes("connector_not_available"))return reply({error:"Connettore non disponibile."},409);return reply({error:"Non è stato possibile avviare la prenotazione. I dati non sono stati conservati."},500);}
 return reply({job:data,status:"QUEUED",message:"Richiesta inserita in coda. La prenotazione non è confermata finché non viene restituita una ricevuta ufficiale."},202);
});