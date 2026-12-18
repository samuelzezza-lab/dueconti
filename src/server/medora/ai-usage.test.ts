import { describe, expect, it } from "vitest";
import {
  estimateMistralEuCostUsdMicros,
  MISTRAL_EU_PRICING_VERSION,
} from "./ai-usage";

describe("Mistral EU usage cost estimation", () => {
  it("calculates input and output token costs separately", () => {
    expect(estimateMistralEuCostUsdMicros(1_000, 1_000)).toBe(825);
  });

  it("rounds upward so a small request is never recorded as free", () => {
    expect(estimateMistralEuCostUsdMicros(1, 0)).toBe(1);
    expect(estimateMistralEuCostUsdMicros(0, 0)).toBe(0);
  });

  it("rejects invalid or out-of-range token counts", () => {
    expect(estimateMistralEuCostUsdMicros(-1, 0)).toBeNull();
    expect(estimateMistralEuCostUsdMicros(1.5, 0)).toBeNull();
    expect(estimateMistralEuCostUsdMicros(10_000_001, 0)).toBeNull();
    expect(estimateMistralEuCostUsdMicros(Number.MAX_SAFE_INTEGER, 0)).toBeNull();
  });

  it("uses a versioned rate card for auditable historical estimates", () => {
    expect(MISTRAL_EU_PRICING_VERSION).toBe("mistral-small-2603-eu-2026-12");
  });
});
