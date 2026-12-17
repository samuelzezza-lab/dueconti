import type { SupabaseClient } from "@supabase/supabase-js";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Extract session_id only after Supabase auth.getUser(token) has verified the
 * JWT signature, issuer, expiry and subject. This helper does not verify JWTs.
 */
export function extractVerifiedMedoraSessionId(token: string, expectedUserId: string): string | null {
  const segments = token.split(".");
  if (segments.length !== 3 || !segments[1] || !uuidPattern.test(expectedUserId)) return null;

  try {
    const payload = JSON.parse(Buffer.from(segments[1], "base64url").toString("utf8")) as Record<string, unknown>;
    if (payload.sub !== expectedUserId || typeof payload.session_id !== "string" ||
        !uuidPattern.test(payload.session_id)) return null;
    return payload.session_id;
  } catch {
    return null;
  }
}

/**
 * Check the verified JWT session against auth.sessions through a server-only
 * SECURITY DEFINER RPC. A successful getUser() alone does not immediately
 * invalidate an access token after sign-out; the session row check closes that gap.
 */
export async function isActiveMedoraAuthSession(
  admin: SupabaseClient<any, any>,
  userId: string,
  verifiedAccessToken: string,
): Promise<boolean> {
  const sessionId = extractVerifiedMedoraSessionId(verifiedAccessToken, userId);
  if (!sessionId) return false;

  const { data, error } = await admin.rpc("is_active_auth_session", {
    p_user_id: userId,
    p_session_id: sessionId,
  });
  return !error && data === true;
}
