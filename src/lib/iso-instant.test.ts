import { describe, expect, it } from "vitest";
import { isCanonicalIsoInstant } from "./iso-instant";

describe("isCanonicalIsoInstant", () => {
  it("accepts canonical UTC instants", () => {
    expect(isCanonicalIsoInstant("2026-12-18T13:45:00.000Z")).toBe(true);
    expect(isCanonicalIsoInstant("2000-02-29T00:00:00.000Z")).toBe(true);
    expect(isCanonicalIsoInstant("9999-12-31T23:59:59.999Z")).toBe(true);
  });

  it("rejects local, offset, partial and non-canonical timestamp forms", () => {
    for (const value of [
      "2026-12-18T13:45",
      "2026-12-18T13:45:00Z",
      "2026-12-18T13:45:00.000+01:00",
      "2026-12-18 13:45:00.000Z",
      "2026-13-18T13:45:00.000Z",
      "2026-02-29T13:45:00.000Z",
      "2026-12-18T25:00:00.000Z",
      null,
      0,
    ]) {
      expect(isCanonicalIsoInstant(value), String(value)).toBe(false);
    }
  });
});
