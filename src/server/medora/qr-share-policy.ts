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
    !Number.isInteger(share.maxViews) ||
    share.maxViews < 1 ||
    share.maxViews > 100 ||
    !Number.isInteger(share.viewCount) ||
    share.viewCount < 0 ||
    !Number.isFinite(Date.parse(share.expiresAt))
  ) {
    return { allowed: false, reason: "invalid_share" };
  }
  if (!verifyQrToken(token, share.tokenSha256)) return { allowed: false, reason: "invalid_token" };
  if (share.revokedAt !== null) return { allowed: false, reason: "revoked" };
  if (Date.parse(share.expiresAt) <= now.getTime()) return { allowed: false, reason: "expired" };
  if (share.viewCount >= share.maxViews) return { allowed: false, reason: "view_limit_reached" };
  return { allowed: true };
}
