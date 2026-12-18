export const MISTRAL_EU_PRICING_VERSION = "mistral-small-2603-eu-2026-12";
export const MEDORA_AI_MAX_OUTPUT_TOKENS = 2_000;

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


/**
 * Reserve a worst-case provider cost before dispatching a request.
 * UTF-8 bytes are a conservative upper bound for input tokens; add 8,192
 * tokens for system/policy overhead and reserve the gateway's 2,000 output
 * token ceiling. This intentionally over-reserves and settles to actual usage.
 */
export function estimateMistralEuReservationCostUsdMicros(
  contentUtf8Bytes: number,
): number | null {
  const SYSTEM_TOKEN_ALLOWANCE = 8_192;
  if (!Number.isSafeInteger(contentUtf8Bytes) || contentUtf8Bytes < 1 ||
      contentUtf8Bytes > 512 * 1024) return null;
  const inputTokenUpperBound = contentUtf8Bytes + SYSTEM_TOKEN_ALLOWANCE;
  return estimateMistralEuCostUsdMicros(inputTokenUpperBound, MEDORA_AI_MAX_OUTPUT_TOKENS);
}
