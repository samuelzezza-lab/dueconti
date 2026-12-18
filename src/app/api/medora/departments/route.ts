import { NextRequest, NextResponse } from "next/server";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { isHealthcareWorkPilotOrganization } from "@/server/medora/sector-boundary";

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

async function getContext(request: NextRequest, organizationId: string, permission: "departments:read" | "departments:manage") {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || token.length > 8_192) return { response: fail("Accesso richiesto.", 401) } as const;

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return { response: fail("Gestione reparti non configurata.", 503) } as const;

  const userClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user || !userData.user.email_confirmed_at) {
    return { response: fail("Accedi con un account email verificato.", 401) } as const;
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "medora" },
  });
  if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) {
    return { response: fail("Sessione revocata o non più attiva.", 401) } as const;
  }

  const { data: memberships, error: membershipError } = await admin.from("memberships")
    .select("organization_id,user_subject,role,status")
    .eq("user_subject", userData.user.id);
  if (membershipError || !memberships) return { response: fail("Impossibile verificare i permessi dell'organizzazione.", 503) } as const;

  const records: MembershipRecord[] = memberships.map((item) => ({
    organizationId: item.organization_id,
    role: item.role,
    status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
  }));
  const context = await resolveMedoraRequestContext(
    { subject: userData.user.id },
    organizationId,
    permission,
    { listForSubject: async () => records },
  );
  if (!context.ok) return { response: fail("Non hai i permessi per questa organizzazione.", 403) } as const;
  if (!(await isHealthcareWorkPilotOrganization(admin, context.principal.organizationId))) return { response: fail("La gestione reparti è disponibile soltanto negli spazi sanitari.", 403) } as const;
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return  { response: fail("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403) } as const;
  return { admin, subject: userData.user.id, role: context.principal.role } as const;
}

export async function GET(request: NextRequest) {
  try {
    const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
    if (!isCanonicalUuid(organizationId)) return fail("Seleziona un'organizzazione valida.", 400);
    const context = await getContext(request, organizationId, "departments:read");
    if ("response" in context) return context.response;

    const { data: units, error: unitsError } = await context.admin.from("organization_units")
      .select("id,name,unit_code,active,created_at")
      .eq("organization_id", organizationId)
      .eq("active", true)
      .order("name", { ascending: true })
      .limit(500);
    if (unitsError || !units) return fail("Impossibile leggere i reparti.", 503);

    if (context.role === "owner" || context.role === "admin") {
      const [{ data: members, error: membersError }, { data: assignments, error: assignmentsError }] = await Promise.all([
        context.admin.from("memberships").select("user_subject,role,status")
          .eq("organization_id", organizationId).eq("status", "active").order("role").limit(500),
        context.admin.from("membership_units").select("department_id,user_subject")
          .eq("organization_id", organizationId).limit(2_000),
      ]);
      if (membersError || !members || assignmentsError || !assignments) {
        return fail("Impossibile leggere collaboratori e assegnazioni.", 503);
      }
      const professionals = await Promise.all(members.map(async (member) => {
        const { data } = await context.admin.auth.admin.getUserById(member.user_subject);
        return { user_subject: member.user_subject, role: member.role, email: data?.user?.email ?? "Account senza email disponibile" };
      }));
      return NextResponse.json({ departments: units, professionals, assignments }, { headers: noStore });
    }

    const { data: assignments, error: assignmentError } = await context.admin.from("membership_units")
      .select("department_id")
      .eq("organization_id", organizationId)
      .eq("user_subject", context.subject);
    if (assignmentError || !assignments) return fail("Impossibile verificare i reparti assegnati.", 503);
    const allowed = new Set(assignments.map((item) => item.department_id));
    return NextResponse.json({
      departments: units.filter((unit) => allowed.has(unit.id)),
    }, { headers: noStore });
  } catch {
    return fail("Servizio reparti temporaneamente non disponibile.", 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    const parsed = await readBoundedJson(request, 4_096);
    if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
    const body = parsed.value;
    const organizationId = typeof body.organizationId === "string" ? body.organizationId : "";
    const action = typeof body.action === "string" ? body.action : "";
    if (!isCanonicalUuid(organizationId) || !["create", "assign", "revoke"].includes(action)) {
      return fail("Operazione o organizzazione non valida.", 400);
    }

    const context = await getContext(request, organizationId, "departments:manage");
    if ("response" in context) return context.response;

    if (action === "create") {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      const unitCode = typeof body.unitCode === "string" ? body.unitCode.trim() : "";
      if (!name || name.length > 120 || unitCode.length > 40) {
        return fail("Nome o codice reparto non valido.", 400);
      }
      const { data, error } = await context.admin.rpc("create_organization_unit", {
        p_organization_id: organizationId,
        p_name: name,
        p_unit_code: unitCode || null,
        p_actor_subject: context.subject,
      });
      if (error || typeof data !== "string" || !isCanonicalUuid(data)) {
        return fail("Non è stato possibile creare il reparto. Verifica che le migrazioni enterprise siano state applicate.", 503);
      }
      return NextResponse.json({ ok: true, departmentId: data }, { status: 201, headers: noStore });
    }

    const departmentId = typeof body.departmentId === "string" ? body.departmentId : "";
    const userSubject = typeof body.userSubject === "string" ? body.userSubject : "";
    if (!isCanonicalUuid(departmentId) || !isCanonicalUuid(userSubject)) {
      return fail("Reparto o collaboratore non valido.", 400);
    }
    const rpc = action === "assign" ? "assign_organization_unit_member" : "revoke_organization_unit_member";
    const { data, error } = await context.admin.rpc(rpc, {
      p_organization_id: organizationId,
      p_department_id: departmentId,
      p_user_subject: userSubject,
      p_actor_subject: context.subject,
    });
    if (error || typeof data !== "boolean") {
      return fail("Non è stato possibile aggiornare l'assegnazione al reparto.", 503);
    }
    return NextResponse.json({ ok: true, changed: data }, { headers: noStore });
  } catch {
    return fail("Servizio reparti temporaneamente non disponibile.", 503);
  }
}
