const publicPaths = new Set([
  "/", "/privacy", "/termini",
  "/favicon.ico", "/icon.svg", "/manifest.webmanifest", "/sw.js",
  "/robots.txt", "/sitemap.xml", "/opengraph-image",
]);

// Medora has no public API endpoints yet. Legacy APIs stay closed until
// separately reviewed and explicitly reintroduced behind Medora auth.
const publicApiPaths = new Set<string>();

export function isPublicApiPath(pathname: string): boolean {
  return publicApiPaths.has(pathname);
}

export function isPublicRequestPath(pathname: string): boolean {
  return publicPaths.has(pathname) || pathname.startsWith("/_next/");
}
