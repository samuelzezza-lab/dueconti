import { verifyQrToken } from "./qr-token";

export type QrSharePolicyRecord = {
  tokenSha256: string;
  expiresAt: string;
  revokedAt: string | null;
  maxViews: number;
  viewCount: number;
};

export type QrShareAccessDecision =
  | { allowed: true }
  | { allowed: false; reason: "invalid_token" | "revoked" | "expired" | "view_limit_reached" | "invalid_share" };

function isCanonicalIsoTimestamp(value: unknown): value is string {
  if (typeof value !== "string" ||
      !/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d{1,3})?Z$/.test(value) ||
      !Number.isFinite(Date.parse(value))) return false;
  const normalized = value.replace(/\\.(\\d{1,3})Z$/, (_, fraction: string) => `.${fraction}`.padEnd(4, "0") + "Z");
  const canonical = new Date(value).toISOString();
  return canonical === normalized || (canonical.endsWith(".000Z") && canonical.slice(0, -5) + "Z" === value);
}

/**
 * Pure preflight check for a QR share. The eventual resolver must atomically
 * increment view_count in the database in the same transaction that grants
 * access; this function alone is not a concurrency-safe view limiter.
 */
export function checkQrShareAccess(
  token: string,
  share: QrSharePolicyRecord,
  now: Date = new Date(),
): QrShareAccessDecision {
  if (
    share.maxViews !== 1 ||
    !Number.isInteger(share.viewCount) ||
    share.viewCount < 0 ||
    share.viewCount > 1 ||
    !isCanonicalIsoTimestamp(share.expiresAt) ||
    !Number.isFinite(now.getTime())
  ) {
    return { allowed: false, reason: "invalid_share" };
  }
  if (!verifyQrToken(token, share.tokenSha256)) return { allowed: false, reason: "invalid_token" };
  if (share.revokedAt !== null) return { allowed: false, reason: "revoked" };
  if (Date.parse(share.expiresAt) <= now.getTime()) return { allowed: false, reason: "expired" };
  if (share.viewCount >= share.maxViews) return { allowed: false, reason: "view_limit_reached" };
  return { allowed: true };
}
