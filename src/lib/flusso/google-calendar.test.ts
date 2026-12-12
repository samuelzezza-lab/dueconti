import { describe, expect, it } from "vitest";
import { decryptGoogleRefreshToken, encryptGoogleRefreshToken } from "./google-calendar";

describe("Google refresh-token encryption", () => {
  const key = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));

  it("encrypts and decrypts a token without returning plaintext", async () => {
    const token = "refresh-token-do-not-log";
    const encrypted = await encryptGoogleRefreshToken(token, key);
    expect(encrypted).not.toContain(token);
    expect(await decryptGoogleRefreshToken(encrypted, key)).toBe(token);
  });

  it("rejects malformed or tampered ciphertext", async () => {
    const encrypted = await encryptGoogleRefreshToken("secret", key);
    const parts = encrypted.split(".");
    parts[2] = parts[2].slice(0, -2) + "aa";
    await expect(decryptGoogleRefreshToken(parts.join("."), key)).rejects.toThrow();
  });

  it("rejects encryption keys that are not 32 bytes", async () => {
    await expect(encryptGoogleRefreshToken("secret", btoa("short"))).rejects.toThrow(/32 bytes/);
  });
});
