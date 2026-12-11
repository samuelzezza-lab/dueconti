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

  // Le API pubbliche di Samuel devono raggiungere le route Next.js:
  // mai trasformare una chiamata API in un redirect HTML verso la homepage.
  if (pathname.startsWith("/api/prezzi-vista/")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return new NextResponse("Not found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  if (isPublicEditorialPath(pathname)) return NextResponse.next();
  return NextResponse.redirect(new URL("/", request.url), 308);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
