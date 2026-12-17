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
