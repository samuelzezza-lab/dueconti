import { describe, expect, it } from "vitest";
import { parseCurrencyAmount } from "../src/lib/italian-number";

describe("parseCurrencyAmount", () => {
  it.each([
    ["12,50", 12.5],
    ["12.50", 12.5],
    ["1.299,90", 1299.9],
    ["1 299,90", 1299.9],
    ["1,299.90", 1299.9],
    ["1.299", 1299],
    ["1,299", 1299],
    ["0,99", 0.99],
  ] as const)("parses %s as %s", (input, expected) => {
    expect(parseCurrencyAmount(input)).toBeCloseTo(expected);
  });

  it.each(["", "abc", "1,,20", ",50", "10."])("rejects malformed amount %s", input => {
    expect(parseCurrencyAmount(input)).toBeNull();
  });
});
