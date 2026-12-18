import { describe, expect, it } from "vitest";
import {
  estimateMistralEuCostUsdMicros,
  estimateMistralEuReservationCostUsdMicros,
  estimateMedoraAiCostUsdMicros,
  estimateMedoraAiReservationCostUsdMicros,
  getMedoraAiPricing,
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
  it("reserves input bytes plus system overhead and the full output ceiling", () => {
    const estimate = estimateMistralEuReservationCostUsdMicros(1_000);
    expect(estimate).not.toBeNull();
    expect(estimate!).toBeGreaterThan(2_500);
    expect(estimate!).toBeLessThan(3_000);
  });
  it("rejects empty, invalid and oversized request bodies", () => {
    expect(estimateMistralEuReservationCostUsdMicros(0)).toBeNull();
    expect(estimateMistralEuReservationCostUsdMicros(-1)).toBeNull();
    expect(estimateMistralEuReservationCostUsdMicros(1.5)).toBeNull();
    expect(estimateMistralEuReservationCostUsdMicros(512 * 1024 + 1)).toBeNull();
  });
});

describe("Configured private AI provider cost estimation", () => {
  const env = {
    MEDORA_AI_INPUT_COST_USD_MICROS_PER_MILLION_TOKENS: "250000",
    MEDORA_AI_OUTPUT_COST_USD_MICROS_PER_MILLION_TOKENS: "1000000",
    MEDORA_AI_PRICING_VERSION: "qwen3-self-hosted-cost-v1",
  };

  it("prices self-hosted inference with an explicit operator rate card", () => {
    expect(getMedoraAiPricing("private_openai_compatible", env)).toEqual({
      inputUsdMicrosPerMillionTokens: 250000,
      outputUsdMicrosPerMillionTokens: 1000000,
      pricingVersion: "qwen3-self-hosted-cost-v1",
    });
    expect(estimateMedoraAiCostUsdMicros("private_openai_compatible", 1000, 1000, env)).toBe(1250);
  });

  it("applies the same explicit rate-card requirement to Google Vertex EU", () => {
    expect(estimateMedoraAiCostUsdMicros("google_vertex_eu", 1000, 1000, env)).toBe(1250);
  });

  it("fails closed when rates or version are absent, malformed, zero or excessive", () => {
    expect(getMedoraAiPricing("private_openai_compatible", {})).toBeNull();
    expect(getMedoraAiPricing("private_openai_compatible", { ...env, MEDORA_AI_INPUT_COST_USD_MICROS_PER_MILLION_TOKENS: "0" })).toBeNull();
    expect(getMedoraAiPricing("private_openai_compatible", { ...env, MEDORA_AI_OUTPUT_COST_USD_MICROS_PER_MILLION_TOKENS: "1.5" })).toBeNull();
    expect(getMedoraAiPricing("private_openai_compatible", { ...env, MEDORA_AI_PRICING_VERSION: "not valid" })).toBeNull();
    expect(getMedoraAiPricing("unknown_provider", env)).toBeNull();
  });

  it("reserves the full output ceiling and rejects costs above the database cap", () => {
    expect(estimateMedoraAiReservationCostUsdMicros("private_openai_compatible", 1000, env)).toBeGreaterThan(2_000);
    const expensive = {
      MEDORA_AI_INPUT_COST_USD_MICROS_PER_MILLION_TOKENS: "1000000000",
      MEDORA_AI_OUTPUT_COST_USD_MICROS_PER_MILLION_TOKENS: "1000000000",
      MEDORA_AI_PRICING_VERSION: "expensive-v1",
    };
    expect(estimateMedoraAiReservationCostUsdMicros("private_openai_compatible", 512 * 1024, expensive)).toBeNull();
  });

  it("rejects invalid and oversized token counts for every provider", () => {
    expect(estimateMedoraAiCostUsdMicros("private_openai_compatible", -1, 0, env)).toBeNull();
    expect(estimateMedoraAiCostUsdMicros("private_openai_compatible", 0, 10_000_001, env)).toBeNull();
  });
});
