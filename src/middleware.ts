import { NextRequest, NextResponse } from "next/server";

const publicPaths = ["/", "/console", "/security", "/privacy", "/chi-siamo", "/fonti", "/guide", "/area-utente", "/termini"];

function isPublicEditorialPath(pathname: string) {
  return publicPaths.includes(pathname) || pathname.startsWith("/guide/");
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next/") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/opengraph-image"
  ) {
    return NextResponse.next();
  }

  // Le API sono protette nelle rispettive route: le pubbliche validano input e
  // limiti, quelle amministrative richiedono i rispettivi segreti. Il middleware
  // non deve bloccarle prima che possano applicare i propri controlli.
  if (pathname.startsWith("/api/")) return NextResponse.next();

  if (isPublicEditorialPath(pathname)) return NextResponse.next();
  return NextResponse.redirect(new URL("/", request.url), 308);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
