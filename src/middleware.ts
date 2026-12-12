import { NextRequest, NextResponse } from "next/server";

const publicPaths = ["/", "/favicon.ico", "/robots.txt", "/sitemap.xml", "/opengraph-image"];
function withSecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(self), microphone=(self), geolocation=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  return response;
}
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/_next/") || pathname.startsWith("/api/") || pathname.startsWith("/p/") || publicPaths.includes(pathname)) {
    return withSecurityHeaders(NextResponse.next());
  }
  return withSecurityHeaders(NextResponse.redirect(new URL("/", request.url), 308));
}
export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
