import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { extractVerifiedMedoraSessionId, isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { calendarAuthorizationUrl, calendarOwnerSubject, hashCalendarState, newCalendarState, type CalendarProvider } from "@/server/medora/calendar-provider";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer" };

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8192) return fail("Accesso richiesto.", 401);

  let input: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (raw.length > 2048) return fail("Richiesta troppo grande.", 413);
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fail("Richiesta non valida.", 400);
    input = parsed as Record<string, unknown>;
  } catch { return fail("Richiesta non valida.", 400); }

  const provider = input.provider;
  const organizationId = input.organizationId;
  const professionalSubject = typeof input.professionalSubject === "string" ? input.professionalSubject : "";
  if ((provider !== "google" && provider !== "microsoft") ||
      typeof organizationId !== "string" || !/^[0-9a-f-]{36}$/i.test(organizationId)) {
    return fail("Seleziona un calendario e uno studio validi.", 400);
  }

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return fail("Servizio agenda non configurato.", 503);

  try {
    const userClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user) return fail("Sessione non valida.", 401);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, db: { schema: "medora" } });
    if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return fail("Sessione revocata o non più attiva.", 401);
    const { data: memberships, error: membershipError } = await admin.from("memberships")
      .select("organization_id,user_subject,role,status").eq("user_subject", userData.user.id);
    if (membershipError || !memberships) return fail("Impossibile verificare lo studio.", 503);
    const records: MembershipRecord[] = memberships.map((m) => ({
      organizationId: m.organization_id, role: m.role,
      status: m.status === "active" ? "active" : m.status === "suspended" ? "suspended" : "invited",
    }));
    const context = await resolveMedoraRequestContext({ subject: userData.user.id }, organizationId, "appointments:write", { listForSubject: async () => records });
    if (!context.ok || !["owner", "admin", "professional"].includes(context.principal.role)) return fail("Solo un professionista o un amministratore può collegare un calendario.", 403);

    let target: string;
    try {
      target = calendarOwnerSubject(userData.user.id, professionalSubject || undefined);
    } catch {
      return fail("Per sicurezza, ogni professionista deve collegare personalmente il proprio account Google o Microsoft.", 403);
    }
    const { data: targetMembership, error: targetError } = await admin.from("memberships")
      .select("user_subject").eq("organization_id", organizationId).eq("user_subject", target).eq("status", "active").maybeSingle();
    if (targetError || !targetMembership) return fail("Il professionista selezionato non appartiene a questo studio.", 400);

    let authUrl: string;
    try { authUrl = calendarAuthorizationUrl(provider as CalendarProvider, "state-placeholder"); }
    catch { return fail("Il collegamento a questo calendario non è ancora configurato dal gestore di Sanità360.", 503); }

    const authSessionId = extractVerifiedMedoraSessionId(token, userData.user.id);
    if (!authSessionId) return fail("Sessione non valida per collegare il calendario.", 401);
    const state = newCalendarState();
    authUrl = calendarAuthorizationUrl(provider as CalendarProvider, state);
    await admin.from("calendar_oauth_states").delete().lt("expires_at", new Date().toISOString());
    const { error: stateError } = await admin.from("calendar_oauth_states").insert({
      state_hash: hashCalendarState(state),
      organization_id: organizationId,
      professional_subject: target,
      initiated_by: userData.user.id,
      auth_session_id: authSessionId,
      provider,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    if (stateError) return fail("Non è stato possibile avviare il collegamento. Riprova.", 503);
    return NextResponse.json({ authorizationUrl: authUrl }, { headers: noStore });
  } catch {
    return fail("Non è stato possibile avviare il collegamento.", 503);
  }
}
