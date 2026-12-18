import { describe, expect, it } from "vitest";
import { isCanonicalUuid } from "../src/server/medora/identifiers";

describe("Sanità360 canonical identifier validation", () => {
  it("accepts canonical RFC 4122 UUIDs independent of hex casing", () => {
    expect(isCanonicalUuid("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa")).toBe(true);
    expect(isCanonicalUuid("AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA")).toBe(true);
    expect(isCanonicalUuid("123e4567-e89b-42d3-a456-426614174000")).toBe(true);
  });

  it("rejects malformed, non-canonical and non-string identifiers", () => {
    for (const value of [
      null, undefined, 123, {}, "not-a-uuid",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa-extra",
      "aaaaaaaa_aaaa_4aaa_8aaa_aaaaaaaaaaaa",
      "aaaaaaaa-aaaa-0aaa-8aaa-aaaaaaaaaaaa",
      "aaaaaaaa-aaaa-4aaa-7aaa-aaaaaaaaaaaa",
    ]) {
      expect(isCanonicalUuid(value)).toBe(false);
    }
  });
});
