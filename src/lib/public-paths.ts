const publicPaths = new Set([
  "/", "/privacy", "/termini", "/paziente",
  "/favicon.ico", "/icon.svg", "/manifest.webmanifest", "/sw.js",
  "/robots.txt", "/sitemap.xml", "/opengraph-image",
]);

// These handlers enforce their own token, login, membership and permission checks.
// The middleware only allows the request to reach the reviewed route handler.
const publicApiPaths = new Set<string>([
  "/api/patient/qr/claim",
  "/api/patient/qr/message",
  "/api/medora/qr-shares",
  "/api/medora/qr-shares/revoke",
  "/api/medora/documents",
  "/api/medora/ai",
]);

function normalizePath(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\\/+$/, "") : pathname;
}

export function isPublicApiPath(pathname: string): boolean {
  return publicApiPaths.has(normalizePath(pathname));
}

export function isPublicRequestPath(pathname: string): boolean {
  const normalizedPath = normalizePath(pathname);
  return publicPaths.has(normalizedPath) ||
    publicApiPaths.has(normalizedPath) ||
    normalizedPath.startsWith("/_next/");
}
