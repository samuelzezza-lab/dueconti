import { describe, expect, it } from "vitest";
import { parseEuroAmount } from "./parse-euro-amount";

const cases: Array<[string, number]> = [
  ["12,50", 12.5],
  ["12.50", 12.5],
  ["1.234,56", 1234.56],
  ["1,234.56", 1234.56],
  ["1.234", 1234],
  ["1 234,56 €", 1234.56],
  ["", 0],
  ["abc", 0],
  ["12,3,4", 0],
];

describe("parseEuroAmount", () => {
  it.each(cases)("parses %s as %s", (input, expected) => {
    expect(parseEuroAmount(input)).toBe(expected);
  });
});
