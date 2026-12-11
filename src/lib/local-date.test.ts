import { describe, expect, it } from "vitest";
import { localDateISO } from "./local-date";

describe("localDateISO", () => {
  it("uses the local calendar date rather than the UTC date", () => {
    const date = new Date(2026, 11, 11, 0, 30, 0);
    expect(localDateISO(date)).toBe("2026-12-11");
  });

  it("pads month and day with zeroes", () => {
    const date = new Date(2026, 0, 5, 12, 0, 0);
    expect(localDateISO(date)).toBe("2026-01-05");
  });
});
