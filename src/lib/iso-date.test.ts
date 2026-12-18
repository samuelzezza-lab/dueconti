import { describe, expect, it } from "vitest";
import { isValidIsoDateOnly } from "./iso-date";

describe("isValidIsoDateOnly", () => {
  it("accepts valid calendar dates with zero-padded fields", () => {
    expect(isValidIsoDateOnly("2026-12-18")).toBe(true);
    expect(isValidIsoDateOnly("2000-02-29")).toBe(true);
    expect(isValidIsoDateOnly("2024-04-30")).toBe(true);
    expect(isValidIsoDateOnly("0001-01-01")).toBe(true);
    expect(isValidIsoDateOnly("9999-12-31")).toBe(true);
  });

  it("rejects impossible dates instead of trusting the YYYY-MM-DD shape", () => {
    for (const value of ["2026-02-29", "2025-02-29", "2026-04-31", "2026-13-01", "2026-00-10", "2026-12-00", "2026-12-32"]) {
      expect(isValidIsoDateOnly(value), value).toBe(false);
    }
  });

  it("rejects non-string, unpadded and timestamp inputs", () => {
    for (const value of [null, undefined, 20261218, "", "2026-2-08", "2026-12-18T10:00:00Z", " 2026-12-18"]) {
      expect(isValidIsoDateOnly(value), String(value)).toBe(false);
    }
  });

  it("applies Gregorian leap-year rules", () => {
    expect(isValidIsoDateOnly("1900-02-29")).toBe(false);
    expect(isValidIsoDateOnly("2000-02-29")).toBe(true);
    expect(isValidIsoDateOnly("2100-02-29")).toBe(false);
  });
});
