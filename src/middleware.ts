import { NextRequest, NextResponse } from "next/server";

const publicPaths = new Set([
  "/", "/chi-siamo", "/fonti", "/privacy", "/termini", "/guide",
  "/favicon.ico", "/icon.svg", "/manifest.webmanifest", "/sw.js",
  "/robots.txt", "/sitemap.xml", "/opengraph-image",
]);
const publicApiPaths = new Set(["/api/offers", "/api/assist"]);

function withSecurityHeaders(response: NextResponse) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  // Geolocation is available only to this origin and still requires browser permission.
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(self), payment=()");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  return response;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Keep the Portale Italia APIs available; unrelated legacy API routes stay closed.
  if (pathname.startsWith("/api/") && !publicApiPaths.has(pathname)) {
    return withSecurityHeaders(new NextResponse(null, { status: 404 }));
  }

  // Serve the current product, its legal/editorial pages and its guide articles.
  const isGuideArticle = pathname.startsWith("/guide/") && pathname.length > "/guide/".length;
  if (publicPaths.has(pathname) || isGuideArticle || pathname.startsWith("/_next/")) {
    return withSecurityHeaders(NextResponse.next());
  }

  // Keep old application routes out of the public navigation.
  return withSecurityHeaders(NextResponse.redirect(new URL("/", request.url), 308));
}

export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
