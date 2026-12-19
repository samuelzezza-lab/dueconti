import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { encryptCalendarSecret } from "@/server/medora/calendar-crypto";
import { calendarRedirectUri, exchangeCalendarCode, getCalendarAccountLabel, hashCalendarState, type CalendarProvider } from "@/server/medora/calendar-provider";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { isHealthcareWorkPilotOrganization } from "@/server/medora/sector-boundary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function returnToApp(status: "connected" | "error", returnToCrm = false, provider?: CalendarProvider) {
  // Never trust the incoming Host header for an OAuth completion redirect.
  // Use the origin registered with the provider or the configured production URL.
  try {
    const configuredUrl = provider
      ? calendarRedirectUri(provider)
      : process.env.SANITA360_PRODUCTION_URL || process.env.NEXT_PUBLIC_APP_URL;
    if (!configuredUrl) throw new Error("Canonical application URL is not configured.");
    const configured = new URL(configuredUrl);
    const localDevelopment = process.env.NODE_ENV !== "production" &&
      configured.protocol === "http:" && ["localhost", "127.0.0.1"].includes(configured.hostname);
    if ((configured.protocol !== "https:" && !localDevelopment) || configured.username || configured.password) {
      throw new Error("Canonical application URL must be a trusted HTTPS origin.");
    }
    const url = new URL("/", configured.origin);
    url.searchParams.set("calendar", status);
    url.searchParams.set("section", "agenda");
    if (returnToCrm) url.searchParams.set("crm", "1");
    return NextResponse.redirect(url, { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  } catch {
    return NextResponse.json({ error: "Indirizzo di ritorno non configurato in modo sicuro." }, {
      status: 503,
      headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
    });
  }
}

export async function GET(request: NextRequest) {
  const providerValue = request.nextUrl.searchParams.get("provider");
  const provider = providerValue === "google" || providerValue === "microsoft" ? providerValue as CalendarProvider : null;
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  if (!provider || !code || !state || code.length > 4096 || state.length > 256) return returnToApp("error", false, provider ?? undefined);

  const url = process.env.MEDORA_SUPABASE_URL;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return returnToApp("error", false, provider ?? undefined);

  let returnToCrm = false;
  try {
    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, db: { schema: "medora" } });
    const { data: oauthState, error: stateError } = await admin.from("calendar_oauth_states")
      .update({ consumed_at: new Date().toISOString() })
      .eq("state_hash", hashCalendarState(state))
      .eq("provider", provider)
      .is("consumed_at", null)
      .gt("expires_at", new Date().toISOString())
      .select("organization_id,professional_subject,initiated_by,auth_session_id,return_to_crm")
      .maybeSingle();
    if (stateError || !oauthState || !oauthState.auth_session_id) return returnToApp("error", false, provider ?? undefined);
    if (!(await isHealthcareWorkPilotOrganization(admin, oauthState.organization_id))) return returnToApp("error", oauthState.return_to_crm === true, provider);
    returnToCrm = oauthState.return_to_crm === true;
    const { data: sessionActive, error: sessionError } = await admin.rpc("is_active_auth_session", {
      p_user_id: oauthState.initiated_by,
      p_session_id: oauthState.auth_session_id,
    });
    if (sessionError || sessionActive !== true) return returnToApp("error", returnToCrm, provider);

    const { data: activeMemberships, error: membershipError } = await admin.from("memberships")
      .select("user_subject,role")
      .eq("organization_id", oauthState.organization_id)
      .in("user_subject", [oauthState.professional_subject, oauthState.initiated_by])
      .eq("status", "active");
    const targetStillActive = activeMemberships?.some((member) => member.user_subject === oauthState.professional_subject);
    const actorMembership = activeMemberships?.find((member) => member.user_subject === oauthState.initiated_by);
    const actorStillAuthorized = oauthState.initiated_by === oauthState.professional_subject ||
      actorMembership?.role === "owner" || actorMembership?.role === "admin";
    if (membershipError || !targetStillActive || !actorMembership || !actorStillAuthorized) return returnToApp("error", returnToCrm, provider);
    const departmentAccess = await requireMedoraResourceDepartmentAccess(admin, oauthState.organization_id, null, oauthState.initiated_by);
    if (!departmentAccess.allowed) return returnToApp("error", returnToCrm, provider);

    const tokens = await exchangeCalendarCode(provider, code);
    if (!tokens.refresh_token) return returnToApp("error", returnToCrm, provider);
    const accountLabel = await getCalendarAccountLabel(provider, tokens.access_token!);
    const payload = JSON.stringify({
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token ?? null,
      expires_at: Date.now() + (tokens.expires_in ?? 3600) * 1000,
      scope: tokens.scope ?? null,
      token_type: tokens.token_type ?? "Bearer",
    });
    const encrypted = encryptCalendarSecret(payload);
    const { data: savedConnection, error: saveError } = await admin.rpc("save_calendar_connection", {
      p_organization_id: oauthState.organization_id,
      p_professional_subject: oauthState.professional_subject,
      p_connected_by: oauthState.initiated_by,
      p_provider: provider,
      p_external_account_label: accountLabel,
      p_external_calendar_id: provider === "google" ? "primary" : "calendar",
      p_credential_ciphertext: encrypted,
    });
    if (saveError || !Array.isArray(savedConnection) || savedConnection.length !== 1) {
      return returnToApp("error", returnToCrm, provider);
    }
    return returnToApp("connected", returnToCrm, provider);
  } catch {
    return returnToApp("error", returnToCrm, provider);
  }
}
