import { afterEach, describe, expect, it, vi } from "vitest";
import { decryptCalendarSecret, encryptCalendarSecret } from "../src/server/medora/calendar-crypto";

afterEach(() => vi.unstubAllEnvs());

describe("Sanità360 calendar credential encryption", () => {
  it("encrypts and decrypts credentials with AES-256-GCM", () => {
    vi.stubEnv("MEDORA_CALENDAR_TOKEN_ENCRYPTION_KEY", Buffer.alloc(32, 7).toString("base64"));
    const payload = JSON.stringify({ access_token: "access-secret", refresh_token: "refresh-secret" });
    const encrypted = encryptCalendarSecret(payload);
    expect(encrypted).not.toContain("access-secret");
    expect(encrypted.split(".")).toHaveLength(3);
    expect(decryptCalendarSecret(encrypted)).toBe(payload);
  });

  it("rejects malformed or non-canonical encryption keys", () => {
    vi.stubEnv("MEDORA_CALENDAR_TOKEN_ENCRYPTION_KEY", "not-a-canonical-key");
    expect(() => encryptCalendarSecret("secret")).toThrow(/Base64/);
    vi.stubEnv("MEDORA_CALENDAR_TOKEN_ENCRYPTION_KEY", Buffer.alloc(31, 7).toString("base64"));
    expect(() => encryptCalendarSecret("secret")).toThrow(/32 random bytes/);
  });

  it("rejects tampered authentication tags and malformed ciphertexts", () => {
    vi.stubEnv("MEDORA_CALENDAR_TOKEN_ENCRYPTION_KEY", Buffer.alloc(32, 7).toString("base64"));
    const encrypted = encryptCalendarSecret("refresh-secret");
    const [iv, tag, body] = encrypted.split(".");
    const tamperedTag = (tag[0] === "A" ? "B" : "A") + tag.slice(1);
    expect(() => decryptCalendarSecret([iv, tamperedTag, body].join(".")).toString()).toThrow();
    expect(() => decryptCalendarSecret("not-a-ciphertext")).toThrow(/invalid/i);
  });
});
