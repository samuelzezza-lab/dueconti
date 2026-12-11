import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set(["https://prezzospesa.it", "https://www.prezzospesa.it", "http://localhost:3000"]);
const cors = (origin?: string | null) => ({
  ...(origin && allowedOrigins.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}),
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const json = (body: unknown, status=200, origin?: string | null) => new Response(JSON.stringify(body),{status,headers:{...cors(origin),"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
async function digest(value:string):Promise<string>{
  const bytes=new TextEncoder().encode(value);
  const hash=await crypto.subtle.digest("SHA-256",bytes);
  return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,"0")).join("");
}
function makeToken():string{
  return [...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,"0")).join("");
}
Deno.serve(async(req)=>{
  const origin=req.headers.get("origin");
  const reply = (body: unknown, status = 200) => json(body, status, origin);
  if(origin&&!allowedOrigins.has(origin))return reply({error:"Origine non autorizzata."},403);
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors(origin)});
  if(req.method!=="POST")return reply({error:"Metodo non consentito"},405);
  const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key)return reply({error:"Configurazione backend mancante"},503,origin);
  const timedFetch: typeof fetch = (input, init = {}) => fetch(input, { ...init, signal: AbortSignal.timeout(15000) });
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:timedFetch}});
  try{
    if(Number(req.headers.get("content-length")||0)>8192)return reply({error:"Richiesta troppo grande."},413);
    const raw=await req.text();
    if(new TextEncoder().encode(raw).byteLength>8192)return reply({error:"Richiesta troppo grande."},413);
    let body: Record<string, unknown>;
    try { body = JSON.parse(raw); } catch { return reply({error:"Richiesta non valida."},400); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return reply({error:"Richiesta non valida."},400);
    const action=String(body.action??"");
    const token=typeof body.token==="string"?body.token:"";
    const ip=req.headers.get("cf-connecting-ip")??req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()??"unknown";
    const ipHash=await digest(ip+":"+url);
    const {data:requestAllowed,error:requestRateError}=await db.rpc("university_quiz_check_rate_limit",{p_bucket:"energy-monitor:"+ipHash,p_limit:120,p_window_seconds:900});
    if(requestRateError)throw requestRateError;
    if(!requestAllowed)return reply({error:"Troppe richieste. Riprova più tardi."},429);
    if(action==="create"){
      const commodity=body.commodity;
      const code=String(body.codice_offerta??"");
      const vat=String(body.partita_iva_venditore??"");
      if(!["E","G","D"].includes(commodity)||!/^\d{11}$/.test(vat)||code.length<1||code.length>100)return reply({error:"Dati offerta non validi"},400);
      const {data:createAllowed,error:rateError}=await db.rpc("university_quiz_check_rate_limit",{p_bucket:"energy-monitor-create:"+ipHash,p_limit:20,p_window_seconds:3600});
      if(rateError)throw rateError;
      if(!createAllowed)return reply({error:"Limite di monitoraggi raggiunto. Riprova più tardi."},429);
      const {data:offer,error:offerError}=await db.from("v_energia_offerte_pubbliche").select("codice_offerta").eq("commodity",commodity).eq("codice_offerta",code).eq("partita_iva_venditore",vat).limit(1).maybeSingle();
      if(offerError||!offer)return reply({error:"Offerta non più attiva o non presente nel catalogo corrente."},404);
      const accessToken=makeToken();
      const tokenHash=await digest(accessToken);
      const {data:monitor,error}=await db.from("energia_monitoraggi").insert({token_hash:tokenHash,commodity,codice_offerta:code,partita_iva_venditore:vat,ip_hash:ipHash}).select("id,stato,created_at").single();
      if(error)throw error;
      return reply({monitoraggio:monitor,token:accessToken});
    }
    if(!token||token.length<32||token.length>128)return reply({error:"Codice monitoraggio non valido"},401);
    const tokenHash=await digest(token);
    const {data:monitor,error:monitorError}=await db.from("energia_monitoraggi").select("id,stato,commodity,codice_offerta,partita_iva_venditore").eq("token_hash",tokenHash).maybeSingle();
    if(monitorError||!monitor)return reply({error:"Monitoraggio non trovato"},404);
    if(action==="events"){
      const {data:events,error}=await db.from("energia_monitoraggi_eventi").select("id,tipo,data_fonte,data_fonte_precedente,dettagli,created_at").eq("monitoraggio_id",monitor.id).order("created_at",{ascending:false}).limit(20);
      if(error)throw error;
      return reply({stato:monitor.stato,events:events??[]});
    }
    if(action==="pause"||action==="resume"||action==="delete"){
      const stato=action==="pause"?"in_pausa":action==="resume"?"attivo":"disattivato";
      const {data,error}=await db.from("energia_monitoraggi").update({stato,updated_at:new Date().toISOString()}).eq("id",monitor.id).select("id,stato").single();
      if(error)throw error;
      return reply({monitoraggio:data});
    }
    return reply({error:"Azione non riconosciuta"},400);
  }catch{
    return reply({error:"Servizio temporaneamente non disponibile."},503);
  }
});
