import { describe, expect, it } from "vitest";
import { isPublicApiPath, isPublicRequestPath } from "../src/lib/public-paths";

describe("Sanità360 public route allowlist", () => {
  it("keeps the demo, patient QR and legal pages public", () => {
    expect(isPublicRequestPath("/")).toBe(true);
    expect(isPublicRequestPath("/privacy")).toBe(true);
    expect(isPublicRequestPath("/termini")).toBe(true);
    expect(isPublicRequestPath("/paziente")).toBe(true);
    expect(isPublicRequestPath("/paziente/")).toBe(true);
  });

  it("allows only reviewed Sanità360 API handlers to enforce their own authorization", () => {
    expect(isPublicApiPath("/api/patient/qr/claim")).toBe(true);
    expect(isPublicApiPath("/api/patient/qr/message")).toBe(true);
    expect(isPublicApiPath("/api/medora/qr-shares")).toBe(false);
    expect(isPublicApiPath("/api/medora/qr-shares/revoke")).toBe(false);
    expect(isPublicApiPath("/api/medora/documents")).toBe(true);
    expect(isPublicApiPath("/api/medora/ai")).toBe(true);
    expect(isPublicApiPath("/api/patient/qr/claim/")).toBe(true);
  });

  it("keeps unrelated legacy APIs closed", () => {
    expect(isPublicApiPath("/api/assist")).toBe(false);
    expect(isPublicApiPath("/api/offers")).toBe(false);
    expect(isPublicRequestPath("/api/assist")).toBe(false);
    expect(isPublicRequestPath("/api/offers")).toBe(false);
  });

  it("redirects legacy product pages and guide routes to the Sanità360 home", () => {
    expect(isPublicRequestPath("/cittadino")).toBe(false);
    expect(isPublicRequestPath("/aziende")).toBe(false);
    expect(isPublicRequestPath("/guide/old-page")).toBe(false);
  });
});
