import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };
function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8192) return fail("Accesso richiesto.", 401);

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 4096) return fail("Richiesta troppo grande.", 413);
    body = JSON.parse(raw);
  } catch { return fail("Richiesta non valida.", 400); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return fail("Richiesta non valida.", 400);
  const input = body as Record<string, unknown>;
  if (typeof input.organizationId !== "string" || typeof input.shareId !== "string" ||
      !/^[0-9a-f-]{36}$/i.test(input.organizationId) || !/^[0-9a-f-]{36}$/i.test(input.shareId)) {
    return fail("Condivisione non valida.", 400);
  }

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return fail("Servizio non configurato.", 503);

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
    const context = await resolveMedoraRequestContext({ subject: userData.user.id }, input.organizationId, "qr:create", { listForSubject: async () => records });
    if (!context.ok) return fail("Non hai i permessi per revocare questa condivisione.", 403);

    const { data: share, error: readError } = await admin.from("qr_shares")
      .select("id,consumed_at,revoked_at,patient_session_revoked_at")
      .eq("organization_id", context.principal.organizationId).eq("id", input.shareId).maybeSingle();
    if (readError) return fail("Impossibile verificare la condivisione.", 503);
    if (!share) return fail("Condivisione non trovata.", 404);

    if (share.consumed_at && !share.patient_session_revoked_at) {
      const { error } = await admin.from("qr_shares").update({ patient_session_revoked_at: new Date().toISOString() })
        .eq("organization_id", context.principal.organizationId).eq("id", share.id).is("patient_session_revoked_at", null);
      if (error) return fail("Non è stato possibile revocare la sessione.", 503);
    } else if (!share.consumed_at && !share.revoked_at) {
      const { error } = await admin.from("qr_shares").update({ revoked_at: new Date().toISOString() })
        .eq("organization_id", context.principal.organizationId).eq("id", share.id).is("revoked_at", null);
      if (error) return fail("Non è stato possibile revocare il codice.", 503);
    }

    const { error: auditError } = await admin.from("audit_events").insert({
      organization_id: context.principal.organizationId,
      actor_subject: userData.user.id,
      action: "patient_qr_revoked",
      resource_type: "qr_share",
      resource_id: share.id,
      metadata: { had_patient_session: Boolean(share.consumed_at) },
    });
    if (auditError) return fail("La revoca è stata applicata, ma il registro di sicurezza non è disponibile. Contatta l'amministratore.", 503);

    return NextResponse.json({ ok: true, revoked: true }, { headers: noStore });
  } catch {
    return fail("Servizio temporaneamente non disponibile.", 503);
  }
}
