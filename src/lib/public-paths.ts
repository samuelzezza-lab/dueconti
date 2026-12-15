const publicPaths = new Set([
  "/", "/cittadino", "/aziende", "/chi-siamo", "/fonti", "/privacy", "/termini", "/guide",
  "/favicon.ico", "/icon.svg", "/manifest.webmanifest", "/sw.js",
  "/robots.txt", "/sitemap.xml", "/opengraph-image",
]);

const publicApiPaths = new Set(["/api/offers", "/api/assist"]);

export function isPublicApiPath(pathname: string): boolean {
  return publicApiPaths.has(pathname);
}

export function isPublicRequestPath(pathname: string): boolean {
  const isGuideArticle = pathname.startsWith("/guide/") && pathname.length > "/guide/".length;
  return publicPaths.has(pathname)
    || publicApiPaths.has(pathname)
    || isGuideArticle
    || pathname.startsWith("/_next/");
}
