import { createHash, randomBytes } from "node:crypto";

/**
 * Create a high-entropy bearer token for a patient-facing QR link.
 * Persist only tokenSha256; show the raw token once in the generated URL.
 * The caller must enforce expiry, revocation, view limits and optional PIN.
 */
export function createQrShareToken(): { token: string; tokenSha256: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenSha256: hashQrShareToken(token) };
}

/** Hash a token before database lookup. Raw tokens must never be logged or stored. */
export function hashQrShareToken(token: string): string {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
    throw new Error("Invalid QR share token.");
  }
  return createHash("sha256").update(token, "utf8").digest("hex");
}
