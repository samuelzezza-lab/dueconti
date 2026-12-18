export const MISTRAL_EU_PRICING_VERSION = "mistral-small-2603-eu-2026-12";

/**
 * Conservative estimate in USD micro-units (1 USD = 1,000,000 micros).
 * EU rates: $0.165 / 1M input tokens and $0.66 / 1M output tokens.
 * Math.ceil avoids rounding a small request down to zero.
 */
export function estimateMistralEuCostUsdMicros(
  inputTokens: number,
  outputTokens: number,
): number | null {
  if (
    !Number.isSafeInteger(inputTokens) || inputTokens < 0 || inputTokens > 10_000_000 ||
    !Number.isSafeInteger(outputTokens) || outputTokens < 0 || outputTokens > 10_000_000
  ) return null;

  const cost = Math.ceil((inputTokens * 165_000 + outputTokens * 660_000) / 1_000_000);
  return Number.isSafeInteger(cost) ? cost : null;
}
