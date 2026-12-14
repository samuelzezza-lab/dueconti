import { describe, expect, it } from "vitest";
import { isPublicApiPath, isPublicRequestPath } from "../src/lib/public-paths";

describe("middleware public request routing", () => {
  it.each(["/api/assist", "/api/offers"])("passes %s through to its route handler", path => {
    expect(isPublicApiPath(path)).toBe(true);
    expect(isPublicRequestPath(path)).toBe(true);
  });

  it("does not expose unrelated API routes", () => {
    expect(isPublicApiPath("/api/admin")).toBe(false);
    expect(isPublicRequestPath("/api/admin")).toBe(false);
  });

  it("preserves public pages and guide articles", () => {
    expect(isPublicRequestPath("/")).toBe(true);
    expect(isPublicRequestPath("/chi-siamo")).toBe(true);
    expect(isPublicRequestPath("/guide/rimborsi-treno")).toBe(true);
    expect(isPublicRequestPath("/private-area")).toBe(false);
  });
});
