import { describe, expect, it } from "vitest";
import { createQrShareToken, hashQrShareToken } from "../src/server/medora/qr-token";

describe("Medora QR share tokens", () => {
  it("creates URL-safe 256-bit tokens and stores only a SHA-256 digest", () => {
    const result = createQrShareToken();
    expect(result.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(result.tokenSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(result.tokenSha256).not.toBe(result.token);
    expect(hashQrShareToken(result.token)).toBe(result.tokenSha256);
  });

  it("generates independent tokens", () => {
    expect(createQrShareToken().token).not.toBe(createQrShareToken().token);
  });

  it("rejects malformed tokens before database lookup", () => {
    expect(() => hashQrShareToken("patient-name-or-id")).toThrow("Invalid QR share token.");
  });
});
