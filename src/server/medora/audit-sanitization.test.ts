import { describe, expect, it } from "vitest";
import {
  isValidMedoraAuditCursor,
  isValidMedoraAuditLimit,
  sanitizeMedoraAuditMetadata,
} from "./audit-sanitization";

describe("Medora audit input validation", () => {
  it("accepts only decimal limits from 1 to 100", () => {
    expect(isValidMedoraAuditLimit("1")).toBe(true);
    expect(isValidMedoraAuditLimit("100")).toBe(true);
    for (const value of ["0", "101", "-1", "1.5", "1e2", "abc", " 5", ""]) {
      expect(isValidMedoraAuditLimit(value)).toBe(false);
    }
  });

  it("accepts only positive decimal cursors up to 20 digits", () => {
    expect(isValidMedoraAuditCursor("1")).toBe(true);
    expect(isValidMedoraAuditCursor("99999999999999999999")).toBe(true);
    for (const value of ["0", "000", "-1", "1.2", "1e2", "x", "123456789012345678901"]) {
      expect(isValidMedoraAuditCursor(value)).toBe(false);
    }
  });

  it("keeps approved metadata keys and neutralizes control characters", () => {
    expect(sanitizeMedoraAuditMetadata({
      task: "one\ntwo\rthree\tfour",
      reason_code: "safe",
      patient_name: "must never be exposed",
      nested: { secret: true },
      page_count: Number.NaN,
    })).toEqual({
      task: "one two three four",
      reason_code: "safe",
    });
  });

  it("rejects arrays and primitive metadata", () => {
    expect(sanitizeMedoraAuditMetadata(["not", "an", "object"])).toEqual({});
    expect(sanitizeMedoraAuditMetadata("not an object")).toEqual({});
  });
});
