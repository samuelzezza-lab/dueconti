const publicPaths = new Set([
  "/", "/privacy", "/termini", "/paziente",
  "/favicon.ico", "/icon.svg", "/manifest.webmanifest", "/sw.js",
  "/robots.txt", "/sitemap.xml", "/opengraph-image",
]);

// Middleware allowlist only: every listed handler must enforce its own
// authentication, active-session, membership, permission, token or rate-limit
// checks. Do not add legacy Portale Italia endpoints here.
const publicApiPaths = new Set<string>([
  // Patient QR: token-scoped public endpoints with rate limiting.
  "/api/patient/qr/claim",
  "/api/patient/qr/message",
  "/api/patient/qr/notice",

  // Authenticated Sanità360 endpoints. Their route handlers validate the
  // bearer session and the user's active studio membership/permissions.
  "/api/medora/qr-shares",
  "/api/medora/qr-shares/revoke",
  "/api/medora/qr-shares/versions",
  "/api/medora/documents",
  "/api/medora/documents/[documentId]",
  "/api/medora/documents/[documentId]/text",
  "/api/medora/ai",
  "/api/medora/practice-cases",
  "/api/medora/practice-cases/[caseId]",
  "/api/medora/privacy-notice",
  "/api/medora/team-invitations",
  "/api/medora/voice/transcribe",

  // Calendar OAuth callback is protected by signed, single-use state;
  // the other calendar endpoints require an authenticated active session.
  "/api/medora/calendar/callback",
  "/api/medora/calendar/connect",
  "/api/medora/calendar/connections",
  "/api/medora/calendar/events/sync",
  "/api/medora/calendar/sync",
]);

function normalizePath(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\\/+$/, "") : pathname;
}

export function isPublicApiPath(pathname: string): boolean {
  const normalizedPath = normalizePath(pathname);
  if (publicApiPaths.has(normalizedPath)) return true;

  // Match only the dynamic ID segment, never arbitrary subpaths.
  return /^\\/api\\/medora\\/documents\\/[^/]+(?:\\/text)?$/.test(normalizedPath) ||
    /^\\/api\\/medora\\/practice-cases\\/[^/]+$/.test(normalizedPath);
}

export function isPublicRequestPath(pathname: string): boolean {
  const normalizedPath = normalizePath(pathname);
  return publicPaths.has(normalizedPath) ||
    isPublicApiPath(normalizedPath) ||
    normalizedPath.startsWith("/_next/");
}
