import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

export const runtime="nodejs";
function authorized(request:NextRequest) {
  const secret=process.env.ADMIN_SECRET;if(!secret)return false;
  const auth=request.headers.get("authorization")||"";
  const token=auth.startsWith("Bearer ")?auth.slice(7):auth.startsWith("Basic ")?(()=>{try{return atob(auth.slice(6)).split(":").slice(1).join(":")}catch{return ""}})():"";
  const a=Buffer.from(token),b=Buffer.from(secret);
  return a.length===b.length&&timingSafeEqual(a,b);
}
export async function POST(request:NextRequest) {
  if(request.headers.get("origin")!==new URL(request.url).origin)return NextResponse.json({error:"Origine non valida."},{status:403});
  if(!authorized(request))return NextResponse.json({error:"Non autorizzato."},{status:401});
  try {
    const contentLength=Number(request.headers.get("content-length")||0);
    if(contentLength>8*1024)return NextResponse.json({error:"Richiesta troppo grande."},{status:413});
    const form=await request.formData();
    const id=String(form.get("id")||"");
    const stato=String(form.get("stato")||"");
    const nota=String(form.get("nota_interna")||"").trim().slice(0,1000);
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)||!["ricevuta","in_verifica","approvata","rifiutata"].includes(stato))return NextResponse.json({error:"Dati non validi."},{status:400});
    const base=process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
    if(!base||!key)return NextResponse.json({error:"Supabase non configurato."},{status:503});
    const response=await fetch(base+"/rest/v1/richieste_adesione_operatori?id=eq."+id,{
      method:"PATCH",headers:{apikey:key,authorization:"Bearer "+key,"content-type":"application/json",prefer:"return=minimal"},
      body:JSON.stringify({stato,nota_interna:nota||null,esaminata_il:stato==="in_verifica"||stato==="approvata"||stato==="rifiutata"?new Date().toISOString():null,updated_at:new Date().toISOString()}),cache:"no-store",signal:AbortSignal.timeout(10000)
    });
    if(!response.ok)throw new Error("Database: "+response.status);
    return NextResponse.redirect(new URL("/admin/operatori/adesioni?esito=salvato",request.url),303);
  } catch {
    return NextResponse.json({error:"Operazione amministrativa temporaneamente non disponibile."},{status:503});
  }
}
