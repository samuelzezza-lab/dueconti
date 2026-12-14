import { NextRequest, NextResponse } from "next/server";

const publicPaths = ["/", "/favicon.ico", "/icon.svg", "/robots.txt", "/sitemap.xml", "/opengraph-image"];
function withSecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  return response;
}
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  // This deployment serves the Operator workspace only. Legacy API handlers and
  // public data endpoints are intentionally not reachable from this hostname.
  if (pathname.startsWith("/api/") || pathname.startsWith("/p/")) {
    return withSecurityHeaders(new NextResponse(null, { status: 404 }));
  }
  if (pathname.startsWith("/_next/") || publicPaths.includes(pathname)) {
    return withSecurityHeaders(NextResponse.next());
  }
  return withSecurityHeaders(NextResponse.redirect(new URL("/", request.url), 308));
}
export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
