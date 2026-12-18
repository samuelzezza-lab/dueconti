import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { encryptCalendarSecret } from "@/server/medora/calendar-crypto";
import { exchangeCalendarCode, getCalendarAccountLabel, hashCalendarState, type CalendarProvider } from "@/server/medora/calendar-provider";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { isHealthcareWorkPilotOrganization } from "@/server/medora/sector-boundary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function returnToApp(request: NextRequest, status: "connected" | "error", returnToCrm = false) {
  // Always return to the same origin that received the signed OAuth callback.
  const url = new URL("/", request.nextUrl.origin);
  url.searchParams.set("calendar", status);
  url.searchParams.set("section", "agenda");
  if (returnToCrm) url.searchParams.set("crm", "1");
  return NextResponse.redirect(url, { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

export async function GET(request: NextRequest) {
  const providerValue = request.nextUrl.searchParams.get("provider");
  const provider = providerValue === "google" || providerValue === "microsoft" ? providerValue as CalendarProvider : null;
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  if (!provider || !code || !state || code.length > 4096 || state.length > 256) return returnToApp(request, "error");

  const url = process.env.MEDORA_SUPABASE_URL;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return returnToApp(request, "error");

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
    if (stateError || !oauthState || !oauthState.auth_session_id) return returnToApp(request, "error");
    if (!(await isHealthcareWorkPilotOrganization(admin, oauthState.organization_id))) return returnToApp(request, "error", oauthState.return_to_crm === true);
    returnToCrm = oauthState.return_to_crm === true;
    const { data: sessionActive, error: sessionError } = await admin.rpc("is_active_auth_session", {
      p_user_id: oauthState.initiated_by,
      p_session_id: oauthState.auth_session_id,
    });
    if (sessionError || sessionActive !== true) return returnToApp(request, "error", returnToCrm);

    const { data: activeMemberships, error: membershipError } = await admin.from("memberships")
      .select("user_subject,role")
      .eq("organization_id", oauthState.organization_id)
      .in("user_subject", [oauthState.professional_subject, oauthState.initiated_by])
      .eq("status", "active");
    const targetStillActive = activeMemberships?.some((member) => member.user_subject === oauthState.professional_subject);
    const actorMembership = activeMemberships?.find((member) => member.user_subject === oauthState.initiated_by);
    const actorStillAuthorized = oauthState.initiated_by === oauthState.professional_subject ||
      actorMembership?.role === "owner" || actorMembership?.role === "admin";
    if (membershipError || !targetStillActive || !actorMembership || !actorStillAuthorized) return returnToApp(request, "error", returnToCrm);
    const departmentAccess = await requireMedoraResourceDepartmentAccess(admin, oauthState.organization_id, null, oauthState.initiated_by);
    if (!departmentAccess.allowed) return returnToApp(request, "error", returnToCrm);

    const tokens = await exchangeCalendarCode(provider, code);
    if (!tokens.refresh_token) return returnToApp(request, "error", returnToCrm);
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
      return returnToApp(request, "error", returnToCrm);
    }
    return returnToApp(request, "connected", returnToCrm);
  } catch {
    return returnToApp(request, "error", returnToCrm);
  }
}
