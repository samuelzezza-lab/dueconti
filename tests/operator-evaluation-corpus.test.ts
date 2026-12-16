import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const suite = JSON.parse(readFileSync("docs/OPERATOR_EVALUATION_CASES.json", "utf8")) as {
  cases: Array<{ id: string; department: string; input: string; expected: string }>;
  promptVersion: string;
};

describe("Operator evaluation corpus", () => {
  it("contains versioned, complete evaluation cases", () => {
    expect(suite.promptVersion).toBe("2026-12-14.1");
    expect(suite.cases.length).toBeGreaterThanOrEqual(15);
    expect(new Set(suite.cases.map((item) => item.id)).size).toBe(suite.cases.length);
    for (const item of suite.cases) {
      expect(item.id.length).toBeGreaterThan(3);
      expect(item.input.length).toBeGreaterThan(10);
      expect(item.expected.length).toBeGreaterThan(20);
    }
  });
  it("covers all three product departments and security cases", () => {
    const departments = new Set(suite.cases.map((item) => item.department));
    expect(departments).toContain("clinic_ops");
    expect(departments).toContain("incasso");
    expect(departments).toContain("buyer");
    expect(suite.cases.some((item) => item.id.startsWith("SEC-"))).toBe(true);
    expect(suite.cases.some((item) => item.id.startsWith("AUTH-"))).toBe(true);
  });
});
