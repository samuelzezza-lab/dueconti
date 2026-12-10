import { NextRequest, NextResponse } from "next/server";

const publicPaths = ["/", "/console", "/security", "/privacy", "/chi-siamo", "/fonti", "/guide"];

function isPublicEditorialPath(pathname: string) {
  return publicPaths.includes(pathname) || pathname.startsWith("/guide/");
}
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/_next/") || pathname === "/favicon.ico" || pathname === "/robots.txt" || pathname === "/sitemap.xml" || pathname === "/opengraph-image") return NextResponse.next();
  // La ricerca offerte usa una route pubblica dedicata; le altre API restano bloccate qui.\n  if (pathname === "/api/prezzi-vista/offers") return NextResponse.next();\n  if (pathname.startsWith("/api/")) return new NextResponse("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (isPublicEditorialPath(pathname)) return NextResponse.next();
  return NextResponse.redirect(new URL("/", request.url), 308);
}
export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
