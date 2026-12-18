import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

function encryptionKey() {
  const encoded = process.env.MEDORA_CALENDAR_TOKEN_ENCRYPTION_KEY ?? "";
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
    throw new Error("Calendar token encryption key must be canonical Base64.");
  }
  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32 || key.toString("base64") !== encoded) {
    throw new Error("Calendar token encryption requires exactly 32 random bytes encoded as Base64.");
  }
  return key;
}

export function encryptCalendarSecret(value: string) {
  if (typeof value !== "string" || value.length < 1 || value.length > 65_536) {
    throw new Error("Calendar credential payload is invalid.");
  }
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map((part) => part.toString("base64url")).join(".");
}

function decodeBase64Url(part: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(part)) throw new Error("Stored calendar credential is invalid.");
  const decoded = Buffer.from(part, "base64url");
  if (decoded.toString("base64url") !== part) throw new Error("Stored calendar credential is invalid.");
  return decoded;
}

export function decryptCalendarSecret(value: string) {
  if (typeof value !== "string" || value.length > 131_072) {
    throw new Error("Stored calendar credential is invalid.");
  }
  const [ivPart, tagPart, encryptedPart, ...extra] = value.split(".");
  if (!ivPart || !tagPart || !encryptedPart || extra.length) {
    throw new Error("Stored calendar credential is invalid.");
  }
  const iv = decodeBase64Url(ivPart);
  const tag = decodeBase64Url(tagPart);
  const encrypted = decodeBase64Url(encryptedPart);
  if (iv.length !== 12 || tag.length !== 16 || encrypted.length < 1) {
    throw new Error("Stored calendar credential is invalid.");
  }
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
}

export type MedoraCalendarCredentials = {
  access_token: string;
  refresh_token: string | null;
  expires_at: number;
  scope?: string | null;
  token_type?: string;
};

/** Validate decrypted database content before any provider token is used. */
export function parseCalendarCredentials(value: string): MedoraCalendarCredentials {
  let parsed: unknown;
  try { parsed = JSON.parse(value); } catch { throw new Error("Stored calendar credentials are invalid."); }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Stored calendar credentials are invalid.");
  }
  const credentials = parsed as Record<string, unknown>;
  if (typeof credentials.access_token !== "string" ||
      credentials.access_token.length < 1 || credentials.access_token.length > 8_192 ||
      !(credentials.refresh_token === null ||
        (typeof credentials.refresh_token === "string" &&
          credentials.refresh_token.length >= 1 && credentials.refresh_token.length <= 8_192)) ||
      typeof credentials.expires_at !== "number" ||
      !Number.isSafeInteger(credentials.expires_at) || credentials.expires_at < 1 ||
      (credentials.scope !== undefined && credentials.scope !== null &&
        (typeof credentials.scope !== "string" || credentials.scope.length > 4_096)) ||
      (credentials.token_type !== undefined &&
        (typeof credentials.token_type !== "string" || credentials.token_type.length > 64))) {
    throw new Error("Stored calendar credentials are invalid.");
  }
  return credentials as MedoraCalendarCredentials;
}
