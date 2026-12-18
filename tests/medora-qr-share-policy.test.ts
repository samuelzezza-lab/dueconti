import { describe, expect, it } from "vitest";
import { checkQrShareAccess } from "../src/server/medora/qr-share-policy";
import { createQrToken, hashQrToken } from "../src/server/medora/qr-token";

describe("Medora QR share access policy", () => {
  const now = new Date("2026-12-16T10:00:00.000Z");
  function share(token: string) {
    return {
      tokenSha256: hashQrToken(token),
      expiresAt: "2026-12-17T10:00:00.000Z",
      revokedAt: null,
      maxViews: 1,
      viewCount: 0,
    };
  }

  it("allows a valid, unexpired, unrevoked share within its view limit", () => {
    const token = createQrToken();
    expect(checkQrShareAccess(token, share(token), now)).toEqual({ allowed: true });
  });

  it("rejects invalid tokens, revoked shares and expired shares", () => {
    const token = createQrToken();
    expect(checkQrShareAccess(createQrToken(), share(token), now)).toEqual({ allowed: false, reason: "invalid_token" });
    expect(checkQrShareAccess(token, { ...share(token), revokedAt: now.toISOString() }, now)).toEqual({ allowed: false, reason: "revoked" });
    expect(checkQrShareAccess(token, { ...share(token), expiresAt: now.toISOString() }, now)).toEqual({ allowed: false, reason: "expired" });
  });

  it("rejects exhausted or malformed view limits", () => {
    const token = createQrToken();
    expect(checkQrShareAccess(token, { ...share(token), viewCount: 1 }, now)).toEqual({ allowed: false, reason: "view_limit_reached" });
    expect(checkQrShareAccess(token, { ...share(token), maxViews: 2 }, now)).toEqual({ allowed: false, reason: "invalid_share" });
    expect(checkQrShareAccess(token, { ...share(token), maxViews: 101 }, now)).toEqual({ allowed: false, reason: "invalid_share" });
    expect(checkQrShareAccess(token, { ...share(token), viewCount: 2 }, now)).toEqual({ allowed: false, reason: "invalid_share" });
  });

  it("rejects non-canonical expiry timestamps and an invalid clock", () => {
    const token = createQrToken();
    expect(checkQrShareAccess(token, { ...share(token), expiresAt: "2026-12-17" }, now)).toEqual({ allowed: false, reason: "invalid_share" });
    expect(checkQrShareAccess(token, { ...share(token), expiresAt: "2026-02-31T10:00:00Z" }, now)).toEqual({ allowed: false, reason: "invalid_share" });
    expect(checkQrShareAccess(token, { ...share(token), expiresAt: "2026-12-17T10:00:00+01:00" }, now)).toEqual({ allowed: false, reason: "invalid_share" });
    expect(checkQrShareAccess(token, { ...share(token), tokenSha256: "not-a-digest" }, now)).toEqual({ allowed: false, reason: "invalid_token" });
    expect(checkQrShareAccess(token, share(token), new Date(Number.NaN))).toEqual({ allowed: false, reason: "invalid_share" });
  });
});
