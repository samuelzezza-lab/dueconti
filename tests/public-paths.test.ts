import { describe, expect, it } from "vitest";
import { isPublicApiPath, isPublicRequestPath } from "../src/lib/public-paths";

describe("Medora public route allowlist", () => {
  it("keeps the demo and legal pages public", () => {
    expect(isPublicRequestPath("/")).toBe(true);
    expect(isPublicRequestPath("/privacy")).toBe(true);
    expect(isPublicRequestPath("/termini")).toBe(true);\n    expect(isPublicRequestPath("/paziente")).toBe(true);\n    expect(isPublicRequestPath("/paziente/")).toBe(true);
  });

  it("allows only reviewed Sanità360 API handlers to enforce their own authorization", () => {\n    expect(isPublicApiPath("/api/patient/qr/claim")).toBe(true);\n    expect(isPublicApiPath("/api/patient/qr/message")).toBe(true);\n    expect(isPublicApiPath("/api/medora/qr-shares")).toBe(true);\n    expect(isPublicApiPath("/api/medora/qr-shares/revoke")).toBe(true);\n    expect(isPublicApiPath("/api/medora/documents")).toBe(true);\n    expect(isPublicApiPath("/api/medora/ai")).toBe(true);\n    expect(isPublicApiPath("/api/patient/qr/claim/")).toBe(true);\n  });\n\n  it("keeps unrelated legacy APIs closed", () => {
    expect(isPublicApiPath("/api/assist")).toBe(false);
    expect(isPublicApiPath("/api/offers")).toBe(false);
    expect(isPublicRequestPath("/api/assist")).toBe(false);
    expect(isPublicRequestPath("/api/offers")).toBe(false);
  });

  it("redirects legacy product pages and guide routes to the Medora home", () => {
    expect(isPublicRequestPath("/cittadino")).toBe(false);
    expect(isPublicRequestPath("/aziende")).toBe(false);
    expect(isPublicRequestPath("/guide/old-page")).toBe(false);
  });
});
