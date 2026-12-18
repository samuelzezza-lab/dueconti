import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Read the assurance claim only after auth.getUser(token) has verified the
 * access token signature, issuer, expiry and subject.
 */
export function extractVerifiedMedoraAssuranceLevel(token: string, expectedUserId: string): "aal1" | "aal2" | null {
  const segments = token.split(".");
  if (segments.length !== 3 || !segments[1] || !expectedUserId) return null;
  try {
    const payload = JSON.parse(Buffer.from(segments[1], "base64url").toString("utf8")) as Record<string, unknown>;
    if (payload.sub !== expectedUserId || (payload.aal !== "aal1" && payload.aal !== "aal2")) return null;
    return payload.aal;
  } catch {
    return null;
  }
}

/**
 * Department isolation always requires MFA, even if an administrator has
 * accidentally left the explicit flag disabled. Lookup errors fail closed.
 */
export async function requireMedoraMfaForOrganization(
  admin: SupabaseClient<any, any>,
  organizationId: string,
  userSubject: string,
  verifiedAccessToken: string,
): Promise<boolean> {
  if (!organizationId || !userSubject || !verifiedAccessToken) return false;
  const { data: verifiedAuth, error: authError } = await admin.auth.getUser(verifiedAccessToken);
  if (authError || verifiedAuth.user?.id !== userSubject) return false;

  const { data: organization, error } = await admin
    .from("organizations")
    .select("access_scope,mfa_required")
    .eq("id", organizationId)
    .maybeSingle();
  if (error || !organization) return false;

  const required = organization.mfa_required === true || organization.access_scope === "department";
  if (!required) return true;
  return extractVerifiedMedoraAssuranceLevel(verifiedAccessToken, userSubject) === "aal2";
}
