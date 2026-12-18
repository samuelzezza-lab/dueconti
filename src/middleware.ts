import { NextRequest, NextResponse } from "next/server";
import { isPublicApiPath, isPublicRequestPath } from "./lib/public-paths";

function withSecurityHeaders(response: NextResponse, isApi = false) {
  response.headers.set("X-DNS-Prefetch-Control", "on");
  response.headers.set("X-Permitted-Cross-Domain-Policies", "none");
  response.headers.set("Origin-Agent-Cluster", "?1");
  response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  // Geolocation is available only to this origin and still requires browser permission.
  response.headers.set("Permissions-Policy", "camera=(self), microphone=(), geolocation=(self), payment=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  response.headers.set("Cross-Origin-Resource-Policy", "same-site");
  if (isApi) {
    response.headers.set("Cache-Control", "no-store, max-age=0");
    response.headers.set("Pragma", "no-cache");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Only explicitly reviewed WorkPilot AI API handlers reach their own authorization checks.
  if (pathname.startsWith("/api/") && !isPublicApiPath(pathname)) {
    return withSecurityHeaders(new NextResponse(null, { status: 404 }), true);
  }

  // Pass public pages AND public API routes to their actual handlers.
  // If an allowed API falls through here, the redirect to "/" turns its
  // request into a homepage request and produces a misleading HTTP 405.
  if (isPublicRequestPath(pathname)) {
    return withSecurityHeaders(NextResponse.next(), pathname.startsWith("/api/"));
  }

  // Keep old application routes out of the public navigation.
  return withSecurityHeaders(NextResponse.redirect(new URL("/", request.url), 308));
}

export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
