import { NextRequest, NextResponse } from "next/server";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { createPatientNoticeVersion, normalizePatientNotice } from "@/server/medora/patient-notice";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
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

async function getAuthorizedContext(request: NextRequest, permission: "team:read" | "settings:manage") {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8_192) return { response: fail("Accesso richiesto.", 401) } as const;

  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId)) {
    return { response: fail("Seleziona uno studio valido.", 400) } as const;
  }

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return { response: fail("Account Sanità360 non configurato.", 503) } as const;

  const userClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return { response: fail("Sessione non valida.", 401) } as const;

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "medora" },
  });
  if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return { response: fail("Sessione revocata o non più attiva.", 401) } as const;
  const { data: memberships, error: membershipError } = await admin.from("memberships")
    .select("organization_id,user_subject,role,status")
    .eq("user_subject", userData.user.id);
  if (membershipError || !memberships) return { response: fail("Impossibile verificare lo studio.", 503) } as const;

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
  if (!context.ok) return { response: fail("Non hai i permessi per questo studio.", 403) } as const;
  if (!(await isHealthcareWorkPilotOrganization(admin, context.principal.organizationId))) return { response: fail("L'informativa paziente è disponibile soltanto negli spazi sanitari.", 403) } as const;
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return  { response: fail("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403) } as const;
  const departmentAccess = await requireMedoraResourceDepartmentAccess(admin, context.principal.organizationId, null, userData.user.id);
  if (!departmentAccess.allowed) return { response: fail("Informativa dello studio non gestibile da un singolo reparto: serve un amministratore dell’organizzazione.", 403) } as const;

  return { admin, subject: userData.user.id, organizationId: context.principal.organizationId } as const;
}

export async function GET(request: NextRequest) {
  try {
    const context = await getAuthorizedContext(request, "team:read");
    if ("response" in context) return context.response;
    const { data, error } = await context.admin.from("organization_patient_notices")
      .select("version,controller_name,contact,notice_text,updated_at")
      .eq("organization_id", context.organizationId)
      .maybeSingle();
    if (error) return fail("Impossibile leggere l'informativa dello studio.", 503);
    if (!data) return NextResponse.json({ notice: null }, { headers: noStore });
    const notice = normalizePatientNotice({
      version: data.version,
      controllerName: data.controller_name,
      contact: data.contact,
      text: data.notice_text,
      updatedAt: data.updated_at,
    });
    if (!notice) return fail("L'informativa salvata non supera i controlli di integrità.", 409);
    return NextResponse.json({ notice }, { headers: noStore });
  } catch {
    return fail("Servizio temporaneamente non disponibile.", 503);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const context = await getAuthorizedContext(request, "settings:manage");
    if ("response" in context) return context.response;

    const parsed = await readBoundedJson(request, 16_384);
    if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
    const input = parsed.value;
    const body = input as Record<string, unknown>;
    if (body.organizationId !== context.organizationId ||
        typeof body.controllerName !== "string" ||
        typeof body.contact !== "string" ||
        typeof body.text !== "string") {
      return fail("Completa i dati del titolare, il contatto e l'informativa.", 400);
    }

    const controllerName = body.controllerName.trim();
    const contact = body.contact.trim();
    const noticeText = body.text.trim();
    if (controllerName.length < 2 || controllerName.length > 200 ||
        contact.length < 5 || contact.length > 300 ||
        noticeText.length < 100 || noticeText.length > 12_000) {
      return fail("Controlla i campi: titolare 2–200 caratteri, contatto 5–300, informativa 100–12.000.", 400);
    }

    const version = createPatientNoticeVersion(controllerName, contact, noticeText);
    const { data, error } = await context.admin.rpc("save_organization_patient_notice", {
      p_organization_id: context.organizationId,
      p_actor_subject: context.subject,
      p_version: version,
      p_controller_name: controllerName,
      p_contact: contact,
      p_notice_text: noticeText,
    });
    if (error || !Array.isArray(data) || data.length !== 1) {
      return fail("Non è stato possibile salvare l'informativa. Verifica i permessi e riprova.", 503);
    }
    const saved = data[0];
    const notice = normalizePatientNotice({
      version: saved.version,
      controllerName: saved.controller_name,
      contact: saved.contact,
      text: saved.notice_text,
      updatedAt: saved.updated_at,
    });
    if (!notice) return fail("La versione salvata non supera i controlli di integrità.", 503);
    return NextResponse.json({ notice }, { headers: noStore });
  } catch {
    return fail("Servizio temporaneamente non disponibile.", 503);
  }
}
