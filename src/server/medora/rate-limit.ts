import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

export type MedoraRateLimitScope =
  | "patient_qr_notice"
  | "patient_qr_claim"
  | "patient_qr_message"
  | "professional_qr_create";

/**
 * Store only an HMAC of the client identifier. The raw IP/session/user identifier
 * never enters the database. The HMAC key is a server-only secret.
 */
export function hashMedoraRateLimitIdentifier(secret: string, identifier: string): string | null {
  if (secret.length < 32 || !identifier || identifier.length > 512) return null;
  return createHmac("sha256", secret).update(identifier).digest("hex");
}

/** Fail closed if the rate-limit RPC or its server-only secret is unavailable. */
export async function consumeMedoraRateLimit(
  admin: SupabaseClient<any, any>,
  secret: string,
  scope: MedoraRateLimitScope,
  identifier: string,
  windowSeconds: number,
  limit: number,
): Promise<boolean> {
  const keyHash = hashMedoraRateLimitIdentifier(secret, identifier);
  if (!keyHash) return false;
  const { data, error } = await admin.rpc("consume_request_rate_limit", {
    p_scope: scope,
    p_key_sha256: keyHash,
    p_window_seconds: windowSeconds,
    p_limit: limit,
  });
  return !error && data === true;
}
