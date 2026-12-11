import {NextRequest,NextResponse} from "next/server";
import {timingSafeEqual} from "node:crypto";
export const runtime="nodejs";
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function authorized(req:NextRequest){
 const secret=process.env.ADMIN_SECRET;if(!secret)return false;
 const auth=req.headers.get("authorization")||"";
 const token=auth.startsWith("Bearer ")?auth.slice(7):auth.startsWith("Basic ")?(()=>{try{return atob(auth.slice(6)).split(":").slice(1).join(":")}catch{return ""}})():"";
 const a=Buffer.from(token),b=Buffer.from(secret);
 return a.length===b.length&&timingSafeEqual(a,b);
}
async function rest(path:string,method="GET",body?:unknown){
 const url=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)throw new Error("Supabase non configurato");
 const r=await fetch(url+"/rest/v1/"+path,{method,headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json",prefer:"return=representation"},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw new Error("Database non disponibile.");
 return r.json();
}
export async function POST(req:NextRequest){
 if(Number(req.headers.get("content-length")||0)>8*1024)return NextResponse.json({error:"Richiesta troppo grande"},{status:413});
 if(req.headers.get("origin")!==new URL(req.url).origin)return NextResponse.json({error:"Origine non valida"},{status:403});
 if(!authorized(req))return NextResponse.json({error:"Non autorizzato"},{status:401,headers:{"WWW-Authenticate":'Basic realm="Radar Italia Moderazione"'}});
 try{
  const form=await req.formData();const id=String(form.get("id")||"");const action=String(form.get("action")||"");
  if(!uuid.test(id)||!["approva","scarta"].includes(action))return NextResponse.json({error:"Richiesta non valida"},{status:400});
  await rest("rpc/moderate_price_report","POST",{p_report_id:id,p_action:action});
  const base=process.env.NEXT_PUBLIC_SITE_URL||"";
  if(action==="approva"&&base&&process.env.REVALIDATE_SECRET)await fetch(base+"/api/revalidate",{method:"POST",headers:{authorization:"Bearer "+process.env.REVALIDATE_SECRET},signal:AbortSignal.timeout(5000)});
  return NextResponse.redirect(new URL("/admin/moderazione?esito="+action,req.url),303);
 }catch{return NextResponse.json({error:"Moderazione temporaneamente non disponibile."},{status:503});}
}
