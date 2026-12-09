import {NextResponse} from "next/server";
import {revalidatePath,revalidateTag} from "next/cache";
import {runWatchers} from "@/lib/watchers/runner";
export const runtime="nodejs";
export const maxDuration=300;
async function handle(request:Request){
 const secret=process.env.CRON_SECRET;
 if(!secret||request.headers.get("authorization")!=="Bearer "+secret)return NextResponse.json({error:"Non autorizzato"},{status:401});
 try{
  const result=await runWatchers();
  if(result.results.some(r=>r.status==="updated")){
   revalidateTag("radar-data","max");
   for(const p of ["/","/confronto","/attese","/prezzi","/radar","/ticket","/azioni"])revalidatePath(p);
  }
  return NextResponse.json(result,{status:result.results.some(r=>r.status==="failed")?207:200});
 }catch(error){return NextResponse.json({error:error instanceof Error?error.message:"Errore interno"},{status:500});}
}
export const GET=handle;
export const POST=handle;
