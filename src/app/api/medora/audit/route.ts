import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { getWorkPilotOrganizationSector } from "@/server/medora/sector-boundary";
import { isValidMedoraAuditCursor, isValidMedoraAuditLimit, sanitizeMedoraAuditMetadata } from "@/server/medora/audit-sanitization";


export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};


function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

export async function GET(request: NextRequest) {
  try {
    const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
    const beforeId = request.nextUrl.searchParams.get("beforeId");
    const rawLimit = request.nextUrl.searchParams.get("limit") ?? "50";
    if (!isCanonicalUuid(organizationId) || !isValidMedoraAuditLimit(rawLimit)) {
      return fail("Organizzazione o intervallo non valido.", 400);
    }
    const limit = Number(rawLimit);
    // Keep the cursor as a decimal string: it may exceed JavaScript's safe integer range.
    if (beforeId && !isValidMedoraAuditCursor(beforeId)) {
      return fail("Il cursore audit non è valido.", 400);
    }

    const header = request.headers.get("authorization") ?? "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!token || token.length > 8_192) return fail("Accesso richiesto.", 401);

    const url = process.env.MEDORA_SUPABASE_URL;
    const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
    const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anonKey || !serviceKey) return fail("Registro audit non configurato.", 503);

    const userClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user || !userData.user.email_confirmed_at) {
      return fail("Accedi con un account email verificato.", 401);
    }

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      db: { schema: "medora" },
    });
    if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) {
      return fail("Sessione revocata o non più attiva.", 401);
    }
    const { data: memberships, error: membershipError } = await admin.from("memberships")
      .select("organization_id,user_subject,role,status")
      .eq("user_subject", userData.user.id);
    if (membershipError || !memberships) return fail("Impossibile verificare i permessi.", 503);

    const records: MembershipRecord[] = memberships.map((item) => ({
      organizationId: item.organization_id,
      role: item.role,
      status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
    }));
    const context = await resolveMedoraRequestContext(
      { subject: userData.user.id }, organizationId, "audit:read",
      { listForSubject: async () => records },
    );
    if (!context.ok) return fail("Registro audit non accessibile.", 403);
    const organizationSector = await getWorkPilotOrganizationSector(admin, context.principal.organizationId);
    if (!organizationSector.ok) return fail("Lo spazio non ha un settore assegnato.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return fail("È richiesta una sessione con autenticazione a più fattori.", 403);

    let query = admin.from("audit_events")
      .select("id,actor_subject,action,resource_type,resource_id,department_id,metadata,created_at")
      .eq("organization_id", context.principal.organizationId)
      .order("id", { ascending: false })
      .limit(limit);
    if (beforeId) query = query.lt("id", beforeId);

    const { data, error } = await query;
    if (error || !data) return fail("Impossibile leggere il registro audit.", 503);
    const visibleEvents = [];
    for (const event of data) {
      const access = await requireMedoraResourceDepartmentAccess(
        admin, context.principal.organizationId, event.department_id ?? null, userData.user.id,
      );
      if (access.allowed) visibleEvents.push(event);
    }
    return NextResponse.json({
      events: visibleEvents.map((event) => ({ ...event, metadata: sanitizeMedoraAuditMetadata(event.metadata) })),
      nextBeforeId: data.length === limit ? String(data[data.length - 1].id) : null,
    }, { headers: noStore });
  } catch {
    return fail("Registro audit temporaneamente non disponibile.", 503);
  }
}
