export const MISTRAL_EU_PRICING_VERSION = "mistral-small-2603-eu-2026-12";
export const MEDORA_AI_MAX_OUTPUT_TOKENS = 2_000;
const MAX_REQUEST_COST_USD_MICROS = 1_000_000_000;
const MAX_RATE_USD_MICROS_PER_MILLION = 1_000_000_000;

export type MedoraAiProvider = "mistral_eu" | "google_vertex_eu" | "private_openai_compatible";
export type MedoraAiPricing = {
  inputUsdMicrosPerMillionTokens: number;
  outputUsdMicrosPerMillionTokens: number;
  pricingVersion: string;
};
export type MedoraAiPricingEnvironment = Record<string, string | undefined>;

function parseConfiguredRate(value: string | undefined): number | null {
  if (!value || !/^\\d{1,10}$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed <= MAX_RATE_USD_MICROS_PER_MILLION
    ? parsed
    : null;
}

/**
 * Mistral EU uses its versioned published rate card. Other providers require an
 * operator-configured internal cost rate; self-hosted inference is not assumed
 * to be free and is priced against the deployment's measured cost model.
 */
export function getMedoraAiPricing(
  provider: string | undefined,
  env: MedoraAiPricingEnvironment,
): MedoraAiPricing | null {
  if (provider === "mistral_eu") {
    return {
      inputUsdMicrosPerMillionTokens: 165_000,
      outputUsdMicrosPerMillionTokens: 660_000,
      pricingVersion: MISTRAL_EU_PRICING_VERSION,
    };
  }
  if (provider !== "private_openai_compatible" && provider !== "google_vertex_eu") return null;

  const input = parseConfiguredRate(env.MEDORA_AI_INPUT_COST_USD_MICROS_PER_MILLION_TOKENS);
  const output = parseConfiguredRate(env.MEDORA_AI_OUTPUT_COST_USD_MICROS_PER_MILLION_TOKENS);
  const version = env.MEDORA_AI_PRICING_VERSION?.trim() ?? "";
  if (input === null || output === null || !/^[a-zA-Z0-9._-]{1,80}$/.test(version)) return null;
  return {
    inputUsdMicrosPerMillionTokens: input,
    outputUsdMicrosPerMillionTokens: output,
    pricingVersion: version,
  };
}

/** Conservative estimate in USD micro-units (1 USD = 1,000,000 micros). */
export function estimateMedoraAiCostUsdMicros(
  provider: string | undefined,
  inputTokens: number,
  outputTokens: number,
  env: MedoraAiPricingEnvironment,
): number | null {
  if (
    !Number.isSafeInteger(inputTokens) || inputTokens < 0 || inputTokens > 10_000_000 ||
    !Number.isSafeInteger(outputTokens) || outputTokens < 0 || outputTokens > 10_000_000
  ) return null;
  const pricing = getMedoraAiPricing(provider, env);
  if (!pricing) return null;
  const cost = Math.ceil((
    inputTokens * pricing.inputUsdMicrosPerMillionTokens +
    outputTokens * pricing.outputUsdMicrosPerMillionTokens
  ) / 1_000_000);
  return Number.isSafeInteger(cost) && cost <= MAX_REQUEST_COST_USD_MICROS ? cost : null;
}

/**
 * Reserve a worst-case provider cost before dispatching a request. UTF-8 bytes
 * are an upper bound for input tokens; include policy overhead and the full
 * output ceiling. A missing custom rate card blocks the request.
 */
export function estimateMedoraAiReservationCostUsdMicros(
  provider: string | undefined,
  contentUtf8Bytes: number,
  env: MedoraAiPricingEnvironment,
): number | null {
  const SYSTEM_TOKEN_ALLOWANCE = 8_192;
  if (!Number.isSafeInteger(contentUtf8Bytes) || contentUtf8Bytes < 1 ||
      contentUtf8Bytes > 512 * 1024) return null;
  return estimateMedoraAiCostUsdMicros(
    provider,
    contentUtf8Bytes + SYSTEM_TOKEN_ALLOWANCE,
    MEDORA_AI_MAX_OUTPUT_TOKENS,
    env,
  );
}

// Backward-compatible helpers retained for existing Mistral-specific tests/callers.
export function estimateMistralEuCostUsdMicros(inputTokens: number, outputTokens: number): number | null {
  return estimateMedoraAiCostUsdMicros("mistral_eu", inputTokens, outputTokens, {});
}
export function estimateMistralEuReservationCostUsdMicros(contentUtf8Bytes: number): number | null {
  return estimateMedoraAiReservationCostUsdMicros("mistral_eu", contentUtf8Bytes, {});
}
