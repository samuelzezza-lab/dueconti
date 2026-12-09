import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
 const secret=process.env.REVALIDATE_SECRET;
 if(!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
  return NextResponse.json({ok:false,error:"unauthorized"},{status:401});
 }
 revalidatePath("/", "layout");
 return NextResponse.json({ok:true,revalidatedAt:new Date().toISOString()});
}
