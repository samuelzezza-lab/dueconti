import { describe, expect, it } from "vitest";
import { createQrToken, hashQrToken, isQrTokenFormatValid, verifyQrToken } from "../src/server/medora/qr-token";

describe("Medora QR bearer tokens", () => {
  it("creates a cryptographically random URL-safe 256-bit token", () => {
    const first = createQrToken();
    const second = createQrToken();
    expect(isQrTokenFormatValid(first)).toBe(true);
    expect(first).toHaveLength(43);
    expect(second).not.toBe(first);
  });

  it("stores a one-way hash and verifies the presented token", () => {
    const token = createQrToken();
    const hash = hashQrToken(token);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toContain(token);
    expect(verifyQrToken(token, hash)).toBe(true);
    expect(verifyQrToken(createQrToken(), hash)).toBe(false);
  });

  it("rejects malformed tokens and hashes", () => {
    expect(isQrTokenFormatValid("guessable-token")).toBe(false);
    expect(() => hashQrToken("guessable-token")).toThrow();
    expect(verifyQrToken("guessable-token", "bad-hash")).toBe(false);
  });
});
