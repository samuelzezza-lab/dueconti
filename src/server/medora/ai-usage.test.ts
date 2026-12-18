import { describe, expect, it } from "vitest";
import {
  estimateMistralEuCostUsdMicros,
  estimateMistralEuReservationCostUsdMicros,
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

describe("Mistral EU monthly budget reservation estimates", () => {
  it("reserves input bytes plus system overhead and the full output ceiling", () => {
    const estimate = estimateMistralEuReservationCostUsdMicros(1_000);
    expect(estimate).not.toBeNull();
    expect(estimate!).toBeGreaterThan(2_500_000);
    expect(estimate!).toBeLessThan(3_000_000);
  });

  it("rejects empty, invalid and oversized request bodies", () => {
    expect(estimateMistralEuReservationCostUsdMicros(0)).toBeNull();
    expect(estimateMistralEuReservationCostUsdMicros(-1)).toBeNull();
    expect(estimateMistralEuReservationCostUsdMicros(1.5)).toBeNull();
    expect(estimateMistralEuReservationCostUsdMicros(512 * 1024 + 1)).toBeNull();
  });
});
