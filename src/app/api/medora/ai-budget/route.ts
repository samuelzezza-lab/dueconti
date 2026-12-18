import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { decideMedoraAiTask } from "@/server/medora/ai-policy";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { getWorkPilotOrganizationSector } from "@/server/medora/sector-boundary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

/** Read-only budget view. Only active studio owners/admins may inspect spend. */
export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8_192) return jsonError("Accesso richiesto.", 401);

  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  if (!isCanonicalUuid(organizationId)) return jsonError("Studio non valido.", 400);

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return jsonError("Account Sanità360 non ancora configurato.", 503);

  try {
    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user) return jsonError("Sessione non valida.", 401);

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      db: { schema: "medora" },
    });
    if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) {
      return jsonError("Sessione revocata o non più attiva.", 401);
    }

    const { data: memberships, error: membershipError } = await admin
      .from("memberships")
      .select("organization_id,user_subject,role,status")
      .eq("user_subject", userData.user.id);
    if (membershipError || !memberships) return jsonError("Impossibile verificare le autorizzazioni dello studio.", 503);

    const membershipRecords: MembershipRecord[] = memberships.map((item) => ({
      organizationId: item.organization_id,
      role: item.role,
      status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
    }));
    const policy = decideMedoraAiTask("professional_assistant_chat");
    if (!policy.allowed) return jsonError("Attività non consentita.", 403);

    const context = await resolveMedoraRequestContext(
      { subject: userData.user.id },
      organizationId,
      policy.permission,
      { listForSubject: async () => membershipRecords },
    );
    if (!context.ok) return jsonError("Non hai i permessi per questo studio.", 403);
    const organizationSector = await getWorkPilotOrganizationSector(admin, context.principal.organizationId);
    if (!organizationSector.ok) return jsonError("Lo spazio non ha un settore assegnato.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return jsonError("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);
    const departmentAccess = await requireMedoraResourceDepartmentAccess(admin, context.principal.organizationId, null, userData.user.id);
    if (!departmentAccess.allowed) return jsonError("Il riepilogo del budget è un dato dell’intera organizzazione: serve un amministratore autorizzato.", 403);
    if (context.principal.role !== "owner" && context.principal.role !== "admin") {
      return jsonError("Solo il titolare o un amministratore può consultare il budget AI.", 403);
    }

    const { data: summary, error: summaryError } = await admin.rpc(
      "get_organization_ai_budget_summary",
      { p_organization_id: context.principal.organizationId },
    );
    if (summaryError) return jsonError("Riepilogo del budget AI temporaneamente non disponibile.", 503);
    if (!summary || typeof summary !== "object") return jsonError("Budget AI non configurato per questo studio.", 404);

    const { data: alerts, error: alertsError } = await admin.rpc(
      "get_organization_ai_budget_alerts",
      { p_organization_id: context.principal.organizationId, p_limit: 20 },
    );
    if (alertsError || !Array.isArray(alerts)) {
      return jsonError("Avvisi del budget AI temporaneamente non disponibili.", 503);
    }

    return NextResponse.json({ budget: summary, alerts }, { headers: noStore });
  } catch {
    return jsonError("Servizio temporaneamente non disponibile.", 503);
  }
}
