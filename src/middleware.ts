import { NextRequest, NextResponse } from "next/server";
import { isPublicApiPath, isPublicRequestPath } from "./lib/public-paths";

function withSecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  // Geolocation is available only to this origin and still requires browser permission.
  response.headers.set("Permissions-Policy", "camera=(self), microphone=(), geolocation=(self), payment=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  response.headers.set("Cross-Origin-Resource-Policy", "same-site");
  return response;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Keep the Portale Italia APIs available; unrelated legacy API routes stay closed.
  if (pathname.startsWith("/api/") && !isPublicApiPath(pathname)) {
    return withSecurityHeaders(new NextResponse(null, { status: 404 }));
  }

  // Pass public pages AND public API routes to their actual handlers.
  // If an allowed API falls through here, the redirect to "/" turns its
  // request into a homepage request and produces a misleading HTTP 405.
  if (isPublicRequestPath(pathname)) {
    return withSecurityHeaders(NextResponse.next());
  }

  // Keep old application routes out of the public navigation.
  return withSecurityHeaders(NextResponse.redirect(new URL("/", request.url), 308));
}

export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
