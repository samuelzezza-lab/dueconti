import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { extractVerifiedMedoraSessionId, isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { calendarAuthorizationUrl, calendarOwnerSubject, hashCalendarState, newCalendarState, type CalendarProvider } from "@/server/medora/calendar-provider";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer" };

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

async function readBoundedJson(request: NextRequest): Promise<{ ok: true; value: Record<string, unknown> } | { ok: false; tooLarge: boolean }> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json" || !request.body) {
    return { ok: false, tooLarge: false };
  }
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > 2_048) return { ok: false, tooLarge: true };
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > 2_048) {
        await reader.cancel();
        return { ok: false, tooLarge: true };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    const parsed: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return { ok: false, tooLarge: false };
    return { ok: true, value: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, tooLarge: false };
  }
}

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8192) return fail("Accesso richiesto.", 401);

  const parsed = await readBoundedJson(request);
  if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
  const input = parsed.value;

  const provider = input.provider;
  const organizationId = input.organizationId;
  const professionalSubject = typeof input.professionalSubject === "string" ? input.professionalSubject : "";
  if ((provider !== "google" && provider !== "microsoft") ||
      !isCanonicalUuid(organizationId)) {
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

    const connectRateLimit = await consumeMedoraRateLimit(
      admin, serviceKey, "professional_calendar_connect",
      organizationId + ":" + userData.user.id, 3600, 5,
    );
    if (connectRateLimit === "unavailable") {
      return fail("Protezione dei collegamenti calendario temporaneamente non disponibile. Riprova.", 503);
    }
    if (connectRateLimit === "limited") {
      return NextResponse.json(
        { error: "Hai raggiunto il limite di 5 nuovi collegamenti calendario per studio ogni ora." },
        { status: 429, headers: { ...noStore, "Retry-After": "3600" } },
      );
    }

    const authSessionId = extractVerifiedMedoraSessionId(token, userData.user.id);
    if (!authSessionId) return fail("Sessione non valida per collegare il calendario.", 401);
    const state = newCalendarState();
    let authUrl: string;
    try { authUrl = calendarAuthorizationUrl(provider as CalendarProvider, state); }
    catch { return fail("Il collegamento a questo calendario non è ancora configurato dal gestore di Sanità360.", 503); }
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
