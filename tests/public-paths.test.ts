import { describe, expect, it } from "vitest";
import { isPublicApiPath, isPublicRequestPath } from "../src/lib/public-paths";

describe("Medora public route allowlist", () => {
  it("keeps the demo and legal pages public", () => {
    expect(isPublicRequestPath("/")).toBe(true);
    expect(isPublicRequestPath("/privacy")).toBe(true);
    expect(isPublicRequestPath("/termini")).toBe(true);
  });

  it("does not expose legacy APIs before Medora authentication exists", () => {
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
