import { afterEach, describe, expect, it, vi } from "vitest";
import { decryptCalendarSecret, encryptCalendarSecret, parseCalendarCredentials } from "../src/server/medora/calendar-crypto";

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

  it("validates decrypted calendar credentials before token use", () => {
    const valid = JSON.stringify({
      access_token: "access-token",
      refresh_token: "refresh-token",
      expires_at: 1_800_000_000_000,
      scope: "Calendars.ReadWrite",
      token_type: "Bearer",
    });
    expect(parseCalendarCredentials(valid)).toMatchObject({
      access_token: "access-token",
      refresh_token: "refresh-token",
      expires_at: 1_800_000_000_000,
    });
    for (const invalid of [
      "not-json",
      "[]",
      JSON.stringify({ access_token: "", refresh_token: "refresh", expires_at: 1 }),
      JSON.stringify({ access_token: "x", refresh_token: 7, expires_at: 1 }),
      JSON.stringify({ access_token: "x", refresh_token: null, expires_at: Number.NaN }),
      JSON.stringify({ access_token: "x", refresh_token: null, expires_at: -1 }),
      JSON.stringify({ access_token: "x", refresh_token: null, expires_at: 1, scope: "s".repeat(4097) }),
      JSON.stringify({ access_token: "x", refresh_token: null, expires_at: 1, token_type: 9 }),
    ]) {
      expect(() => parseCalendarCredentials(invalid)).toThrow(/credentials are invalid/i);
    }
  });

  it("rejects oversized stored access and refresh tokens", () => {
    for (const credentials of [
      { access_token: "a".repeat(8_193), refresh_token: null, expires_at: 1 },
      { access_token: "a", refresh_token: "r".repeat(8_193), expires_at: 1 },
    ]) {
      expect(() => parseCalendarCredentials(JSON.stringify(credentials)))
        .toThrow(/credentials are invalid/i);
    }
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
