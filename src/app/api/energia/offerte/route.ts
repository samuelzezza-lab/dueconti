import { NextRequest, NextResponse } from "next/server";

export const runtime="nodejs";
export const dynamic="force-dynamic";

const selectFields="commodity,codice_offerta,partita_iva_venditore,nome_offerta,tipo_cliente,tipo_prezzo,data_fine,data_fonte,fonte_url,contatti,componenti";

export async function GET(request:NextRequest) {
  const params=request.nextUrl.searchParams;
  const commodity=params.get("commodity")||"all";
  const priceType=params.get("tipo_prezzo")||"all";
  const offset=Number(params.get("offset")||0);
  const limit=Number(params.get("limit")||30);
  if(!["all","E","G","D"].includes(commodity)||!["all","01","02","03","04"].includes(priceType)||!Number.isInteger(offset)||offset<0||offset>10000||!Number.isInteger(limit)||limit<1||limit>50) {
    return NextResponse.json({error:"Filtri non validi."},{status:400});
  }
  const base=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!base||!key)return NextResponse.json({error:"Feed energia non configurato."},{status:503});
  const url=new URL(base+"/rest/v1/v_energia_offerte_pubbliche");
  url.searchParams.set("select",selectFields);
  url.searchParams.set("tipo_cliente","eq.01");
  url.searchParams.set("order","nome_offerta.asc");\n  url.searchParams.set("limit",String(limit));\n  url.searchParams.set("offset",String(offset));
  if(commodity!=="all")url.searchParams.set("commodity","eq."+commodity);
  if(priceType!=="all")url.searchParams.set("tipo_prezzo","eq."+priceType);
  const response=await fetch(url,{
    headers:{apikey:key,authorization:"Bearer "+key,prefer:"count=exact"},
    next:{revalidate:900},
  });
  if(!response.ok)return NextResponse.json({error:"Impossibile leggere le offerte ARERA ("+response.status+")."},{status:502});
  const range=response.headers.get("content-range")||"";
  const totalPart=range.split("/")[1];
  const total=totalPart&&totalPart!=="*"?Number(totalPart):offset+(await response.clone().json() as unknown[]).length;
  const offers=await response.json();
  return NextResponse.json({offers,total,offset,limit},{headers:{"Cache-Control":"public, max-age=60, stale-while-revalidate=300"}});
}
