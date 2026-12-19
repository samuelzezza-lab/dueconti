const publicPaths = new Set([
  "/", "/privacy", "/termini", "/cookie", "/paziente", "/patient/qr",
  "/favicon.ico", "/icon.svg", "/manifest.webmanifest", "/sw.js",
  "/robots.txt", "/sitemap.xml", "/opengraph-image",
]);

// Middleware allowlist only: every listed handler enforces its own
// authentication, active-session, membership, permission, token or rate-limit
// checks. Do not add legacy Portale Italia endpoints here.
const publicApiPaths = new Set<string>([
  // Authenticated WorkPilot AI endpoints. Their route handlers validate the
  // bearer session and the user's active studio membership/permissions.
  "/api/medora/audit",
  "/api/medora/departments",
  "/api/medora/documents",
  "/api/medora/patient-pdf",
  "/api/medora/ai",
  "/api/medora/ai-budget",
  "/api/medora/practice-cases",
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
  // Professional CRM calendar event writes; route enforces active session,
  // organization membership, appointments:write permission and rate limits.
  "/api/medora/professional-calendar/events",
  // Professional CRM contacts/jobs and quotes; handlers enforce session,
  // organization membership, sector scoping and write permissions.
  "/api/medora/professional-crm",
  "/api/medora/professional-quotes",

  // Retired QR endpoints expose only a static 410 response; no patient data or QR operation is reachable.
  "/api/medora/qr-shares",
  "/api/medora/qr-shares/revoke",
  "/api/medora/qr-shares/versions",
  "/api/patient/qr/claim",
  "/api/patient/qr/message",
  "/api/patient/qr/notice",
]);

function normalizePath(pathname: string): string {
  let normalized = pathname;
  while (normalized.length > 1 && normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}

export function isPublicApiPath(pathname: string): boolean {
  const normalizedPath = normalizePath(pathname);
  if (publicApiPaths.has(normalizedPath)) return true;

  // Allow exactly one dynamic ID segment, optionally followed by /text.
  const segments = normalizedPath.split("/");
  if (segments[1] !== "api" || segments[2] !== "medora" || !segments[4]) return false;
  if (segments[3] === "documents") {
    return segments.length === 5 || (segments.length === 6 && segments[5] === "text");
  }
  if (segments[3] === "practice-cases") return segments.length === 5;
  return false;
}

export function isPublicRequestPath(pathname: string): boolean {
  const normalizedPath = normalizePath(pathname);
  return publicPaths.has(normalizedPath) ||
    isPublicApiPath(normalizedPath) ||
    normalizedPath.startsWith("/_next/");
}
