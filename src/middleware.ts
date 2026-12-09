import {NextRequest,NextResponse} from "next/server";
export function middleware(request:NextRequest){
 const secret=process.env.ADMIN_SECRET;
 if(!secret)return new NextResponse("Area amministrativa non configurata",{status:404});
 const auth=request.headers.get("authorization")||"";
 const basic="Basic "+btoa("admin:"+secret);
 if(auth===basic||auth==="Bearer "+secret)return NextResponse.next();
 return new NextResponse("Autenticazione richiesta",{status:401,headers:{"WWW-Authenticate":'Basic realm="Radar Italia Moderazione", charset="UTF-8"',"Cache-Control":"no-store"}});
}
export const config={matcher:["/admin/moderazione/:path*","/api/admin/moderazione","/admin/operatori/:path*","/api/admin/operatori/:path*"]};
