import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const DATA_URL = Deno.env.get("SUPABASE_URL")!;
const DATA_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
  ?? (Deno.env.get("SUPABASE_SECRET_KEYS") ? JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!).default : "");
const AUTH_URL = "https://cetoufgylarhsvjbmbxb.supabase.co";
const AUTH_PUBLIC_KEY = "sb_publishable_ZB8wJti6f9vNVNjd_j4YHg_mXt6fypP";

function reply(data: unknown, status=200, origin="") {
  const allowed = origin && (/^https:\/\/(?:[a-z0-9-]+\.)*prezzospesa\.it$/i.test(origin) || /^http:\/\/localhost(?::\d+)?$/i.test(origin)) ? origin : "https://prezzospesa.it";
  return new Response(JSON.stringify(data), {status,headers:{
    "Access-Control-Allow-Origin":allowed,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin"
  }});
}
async function rpc(name:string,args:Record<string,unknown>) {
  const response=await fetch(`${DATA_URL}/rest/v1/rpc/${name}`,{method:"POST",headers:{
    apikey:DATA_KEY,...(DATA_KEY.startsWith("sb_secret_")?{}:{Authorization:`Bearer ${DATA_KEY}`}),"Content-Type":"application/json"
  },body:JSON.stringify(args)});
  const body=await response.text();
  if(!response.ok) throw new Error(`Database request failed (${response.status}): ${body.slice(0,180)}`);
  return body?JSON.parse(body):null;
}
Deno.serve(async(req:Request)=>{
  const origin=req.headers.get("origin")||"";
  if(req.method==="OPTIONS") return new Response("ok",{headers:{"Access-Control-Allow-Origin":origin||"https://prezzospesa.it","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS"}});
  if(req.method!=="POST") return reply({error:"Metodo non consentito."},405,origin);
  try{
    const auth=(req.headers.get("authorization")||"").replace(/^Bearer\s+/i,"");
    if(!auth||auth.length>8192) return reply({error:"Accedi al tuo account per usare le flashcard."},401,origin);
    const checked=await fetch(`${AUTH_URL}/auth/v1/user`,{headers:{apikey:AUTH_PUBLIC_KEY,Authorization:`Bearer ${auth}`},cache:"no-store"});
    if(!checked.ok) return reply({error:"Sessione scaduta. Accedi di nuovo."},401,origin);
    const user=await checked.json();
    if(user?.is_anonymous||(!user?.email_confirmed_at&&!user?.confirmed_at)) return reply({error:"Conferma il tuo indirizzo email prima di studiare."},403,origin);
    const userId=String(user?.id||"");
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) return reply({error:"Account non valido."},401,origin);
    const requestAllowed=await rpc("university_quiz_check_rate_limit",{
      p_bucket:`flashcards-user:${userId}`,p_limit:120,p_window_seconds:600
    });
    if(!requestAllowed) return reply({error:"Hai effettuato troppe operazioni di ripasso. Riprova tra qualche minuto."},429,origin);
    const body=await req.json().catch(()=>({}));
    if(body?.action==="session"){
      const active=await rpc("get_university_active_subject",{p_user_id:userId});
      if(!active?.subject_id) return reply({error:"Seleziona prima una materia nella sezione Quiz universitari.",reason:"no_active_subject"},409,origin);
      const data=await rpc("get_flashcard_session",{p_user_id:userId,p_subject_id:active.subject_id,p_limit:20});
      return reply({subject_id:active.subject_id,...data},200,origin);
    }
    if(body?.action==="review"){
      const id=typeof body?.flashcard_id==="string"?body.flashcard_id:"";
      const rating=typeof body?.rating==="string"?body.rating:"";
      if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)||!["known","unsure","unknown"].includes(rating)) return reply({error:"Valutazione non valida."},400,origin);
      const result=await rpc("review_flashcard",{p_user_id:userId,p_flashcard_id:id,p_rating:rating});
      return reply(result,200,origin);
    }
    return reply({error:"Operazione non riconosciuta."},400,origin);
  }catch(error){console.error("university-flashcards",error);return reply({error:"Non riesco a caricare le flashcard. Riprova."},500,origin);}
});
