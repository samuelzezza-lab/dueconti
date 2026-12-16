import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const TOKEN_BYTES = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** Generate an opaque 256-bit bearer token. Store only its SHA-256 hash. */
export function createQrToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

/** Hash a token before persisting it; never store the bearer token itself. */
export function hashQrToken(token: string): string {
  if (!isQrTokenFormatValid(token)) {
    throw new Error("Formato del token QR non valido.");
  }
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function isQrTokenFormatValid(token: string): boolean {
  return TOKEN_PATTERN.test(token);
}

/** Compare a presented token with a stored SHA-256 hash in constant time. */
export function verifyQrToken(token: string, storedHash: string): boolean {
  if (!isQrTokenFormatValid(token) || !/^[a-f0-9]{64}$/i.test(storedHash)) {
    return false;
  }
  const actual = createHash("sha256").update(token, "utf8").digest();
  const expected = Buffer.from(storedHash, "hex");
  return expected.length === actual.length && timingSafeEqual(actual, expected);
}
