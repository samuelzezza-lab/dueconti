import { NextRequest, NextResponse } from "next/server";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { createClient } from "@supabase/supabase-js";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { isHealthcareWorkPilotOrganization } from "@/server/medora/sector-boundary";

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

  const parsed = await readBoundedJson(request, 4096);
  if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
  const input = parsed.value;
  if (typeof input.organizationId !== "string" || typeof input.shareId !== "string" ||
      !isCanonicalUuid(input.organizationId) || !isCanonicalUuid(input.shareId)) {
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
    if (!(await isHealthcareWorkPilotOrganization(admin, context.principal.organizationId))) return fail("Le condivisioni paziente sono disponibili soltanto negli spazi sanitari.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return fail("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);

    const { data: share, error: shareError } = await admin.from("qr_shares")
      .select("id,department_id")
      .eq("organization_id", context.principal.organizationId)
      .eq("id", input.shareId)
      .maybeSingle();
    if (shareError) return fail("Impossibile verificare la condivisione.", 503);
    if (!share) return fail("Condivisione non trovata.", 404);
    const departmentAccess = await requireMedoraResourceDepartmentAccess(
      admin, context.principal.organizationId, share.department_id ?? null, userData.user.id,
    );
    if (!departmentAccess.allowed) return fail("Condivisione non accessibile: reparto non autorizzato o controllo non disponibile.", 403);

    const { data: result, error: revokeError } = await admin.rpc("revoke_patient_qr_share", {
      p_organization_id: context.principal.organizationId,
      p_share_id: input.shareId,
      p_actor_subject: userData.user.id,
    });
    if (revokeError) return fail("Non è stato possibile completare la revoca della condivisione.", 503);
    if (!Array.isArray(result) || result.length !== 1) return fail("Condivisione non trovata.", 404);

    return NextResponse.json({
      ok: true,
      revoked: result[0].revoked === true,
      hadPatientSession: result[0].had_patient_session === true,
    }, { headers: noStore });
  } catch {
    return fail("Servizio temporaneamente non disponibile.", 503);
  }
}
