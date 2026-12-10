import { NextRequest, NextResponse } from "next/server";

const publicPaths = ["/", "/console", "/security", "/privacy"];
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/_next/") || pathname === "/favicon.ico" || pathname === "/robots.txt" || pathname === "/sitemap.xml" || pathname === "/opengraph-image") return NextResponse.next();
  if (pathname.startsWith("/api/")) return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (publicPaths.includes(pathname)) return NextResponse.next();
  return NextResponse.redirect(new URL("/", request.url), 308);
}
export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
