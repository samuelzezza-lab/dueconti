import { NextRequest, NextResponse } from "next/server";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { getWorkPilotOrganizationSector } from "@/server/medora/sector-boundary";
import { isValidIsoDateOnly } from "@/lib/iso-date";
import { isValidAppointmentWindow } from "@/lib/appointment-window";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };
const sectors = ["finance", "electric", "plumbing", "legal", "construction", "automotive", "real_estate", "logistics", "hospitality", "hr", "other"] as const;
const statuses = ["planned", "in_progress", "waiting", "completed", "cancelled"] as const;
type Sector = typeof sectors[number];
type Status = typeof statuses[number];

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}
function cleanText(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text && text.length <= max ? text : null;
}
async function resolveContext(request: NextRequest, permission: "appointments:read" | "appointments:write") {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || token.length > 8192) return { response: fail("Accesso richiesto.", 401) } as const;
  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  if (!isCanonicalUuid(organizationId)) return { response: fail("Seleziona uno studio valido.", 400) } as const;
  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return { response: fail("Account non configurato.", 503) } as const;
  const userClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return { response: fail("Sessione non valida.", 401) } as const;
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, db: { schema: "medora" } });
  if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return { response: fail("Sessione revocata o non più attiva.", 401) } as const;
  const { data: memberships, error } = await admin.from("memberships").select("organization_id,user_subject,role,status").eq("user_subject", userData.user.id);
  if (error || !memberships) return { response: fail("Impossibile verificare lo studio.", 503) } as const;
  const records: MembershipRecord[] = memberships.map((item) => ({
    organizationId: item.organization_id, role: item.role,
    status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
  }));
  const context = await resolveMedoraRequestContext({ subject: userData.user.id }, organizationId, permission, { listForSubject: async () => records });
  if (!context.ok) return { response: fail("Non hai i permessi per questa operazione nello studio selezionato.", 403) } as const;
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return  { response: fail("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403) } as const;
  const organizationSector = await getWorkPilotOrganizationSector(admin, context.principal.organizationId);
  if (!organizationSector.ok) return { response: fail("Lo spazio non ha un settore assegnato. Crea uno spazio dedicato al settore.", 403) } as const;
  const departmentAccess = await requireMedoraResourceDepartmentAccess(admin, context.principal.organizationId, null, userData.user.id);
  if (!departmentAccess.allowed) return { response: fail("Gestionale non disponibile per questo reparto finché contatti e lavori non sono associati a un reparto verificabile.", 403) } as const;
  return { admin, subject: userData.user.id, organizationId: context.principal.organizationId, sectorId: organizationSector.sectorId } as const;
}
export async function GET(request: NextRequest) {
  try {
    const context = await resolveContext(request, "appointments:read");
    if ("response" in context) return context.response;
    const sector = request.nextUrl.searchParams.get("sector") ?? "";
    if (!sectors.includes(sector as Sector)) return fail("Settore non valido per il gestionale professionale.", 400);
    if (sector !== context.sectorId) return fail("Questo spazio è associato a un altro settore. Seleziona lo spazio corretto.", 403);
    const [contacts, jobs] = await Promise.all([
      context.admin.from("professional_contacts").select("id,display_name,company,email,phone,created_at,updated_at")
        .eq("organization_id", context.organizationId).eq("sector", sector).order("display_name").limit(300),
      context.admin.from("professional_jobs").select("id,contact_id,title,description,status,due_on,scheduled_starts_at,scheduled_ends_at,amount,currency,created_at,updated_at")
        .eq("organization_id", context.organizationId).eq("sector", sector).order("updated_at", { ascending: false }).limit(300),
    ]);
    if (contacts.error || jobs.error) return fail("Gestionale non ancora disponibile: verifica l'applicazione della migrazione 0047.", 503);
    return NextResponse.json({ contacts: contacts.data ?? [], jobs: jobs.data ?? [] }, { headers: noStore });
  } catch { return fail("Servizio temporaneamente non disponibile.", 503); }
}

export async function POST(request: NextRequest) {
  try {
    const context = await resolveContext(request, "appointments:write");
    if ("response" in context) return context.response;
    const parsed = await readBoundedJson(request, 8_192);
    if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
    const body = parsed.value;
    const sector = body.sector;
    if (typeof sector !== "string" || !sectors.includes(sector as Sector)) return fail("Settore non valido.", 400);
    if (sector !== context.sectorId) return fail("Questo spazio è associato a un altro settore. Seleziona lo spazio corretto.", 403);

    if (body.type === "contact") {
      const displayName = cleanText(body.displayName, 160);
      const company = body.company === "" || body.company == null ? null : cleanText(body.company, 160);
      const email = body.email === "" || body.email == null ? null : cleanText(body.email, 254);
      const phone = body.phone === "" || body.phone == null ? null : cleanText(body.phone, 40);
      if (!displayName || (body.company && !company) || (body.email && (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) || (body.phone && !phone)) return fail("Controlla nome, email e telefono.", 400);
      const { data, error } = await context.admin.from("professional_contacts").insert({
        organization_id: context.organizationId, sector, display_name: displayName,
        company, email, phone, created_by: context.subject,
      }).select("id,display_name,company,email,phone,created_at,updated_at").single();
      if (error || !data) return fail("Non è stato possibile salvare il contatto.", 503);
      await context.admin.from("audit_events").insert({ organization_id: context.organizationId, actor_subject: context.subject, action: "professional_contact_created", resource_type: "professional_contact", resource_id: data.id, metadata: { source: "professional_crm" } });
      return NextResponse.json({ contact: data }, { status: 201, headers: noStore });
    }

    if (body.type === "job") {
      const title = cleanText(body.title, 180);
      const description = body.description === "" || body.description == null ? null : cleanText(body.description, 4000);
      const contactId = body.contactId === "" || body.contactId == null ? null : typeof body.contactId === "string" ? body.contactId : "invalid";
      const dueOn = body.dueOn === "" || body.dueOn == null ? null : typeof body.dueOn === "string" ? body.dueOn : "invalid";
      const scheduledStartsAt = body.scheduledStartsAt === "" || body.scheduledStartsAt == null ? null : typeof body.scheduledStartsAt === "string" ? body.scheduledStartsAt : "invalid";
      const scheduledEndsAt = body.scheduledEndsAt === "" || body.scheduledEndsAt == null ? null : typeof body.scheduledEndsAt === "string" ? body.scheduledEndsAt : "invalid";
      const startMs = scheduledStartsAt ? Date.parse(scheduledStartsAt) : Number.NaN;
      const endMs = scheduledEndsAt ? Date.parse(scheduledEndsAt) : Number.NaN;
      const hasSchedule = Boolean(scheduledStartsAt || scheduledEndsAt);
      const amount = body.amount === "" || body.amount == null ? null : (typeof body.amount === "string" || typeof body.amount === "number") ? Number(body.amount) : Number.NaN;
      const status = body.status ?? "planned";
      if (!title || (body.description && !description) || (contactId && !isCanonicalUuid(contactId)) ||
          (dueOn && !isValidIsoDateOnly(dueOn)) ||
          (hasSchedule && (!scheduledStartsAt || !scheduledEndsAt || !isValidAppointmentWindow(scheduledStartsAt, scheduledEndsAt))) ||
          (amount !== null && (!Number.isFinite(amount) || amount < 0 || amount > 9999999999)) ||
          !statuses.includes(status as Status)) return fail("Controlla titolo, stato, date, orari e importo.", 400);
      if (contactId) {
        const { data: contact } = await context.admin.from("professional_contacts").select("id")
          .eq("id", contactId).eq("organization_id", context.organizationId).eq("sector", sector).maybeSingle();
        if (!contact) return fail("Il contatto selezionato non appartiene a questo studio o settore.", 400);
      }
      const { data, error } = await context.admin.from("professional_jobs").insert({
        organization_id: context.organizationId, contact_id: contactId, sector, title, description,
        status: status as Status, due_on: dueOn, scheduled_starts_at: scheduledStartsAt ? new Date(startMs).toISOString() : null,
        scheduled_ends_at: scheduledEndsAt ? new Date(endMs).toISOString() : null, amount, created_by: context.subject, updated_by: context.subject,
      }).select("id,contact_id,title,description,status,due_on,scheduled_starts_at,scheduled_ends_at,amount,currency,created_at,updated_at").single();
      if (error || !data) return fail("Non è stato possibile salvare il lavoro.", 503);
      await context.admin.from("audit_events").insert({ organization_id: context.organizationId, actor_subject: context.subject, action: "professional_job_created", resource_type: "professional_job", resource_id: data.id, metadata: { source: "professional_crm" } });
      return NextResponse.json({ job: data }, { status: 201, headers: noStore });
    }
    return fail("Tipo di elemento non riconosciuto.", 400);
  } catch { return fail("Servizio temporaneamente non disponibile.", 503); }
}

export async function PATCH(request: NextRequest) {
  try {
    const context = await resolveContext(request, "appointments:write");
    if ("response" in context) return context.response;
    const parsed = await readBoundedJson(request, 8_192);
    if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
    const body = parsed.value;
    if (typeof body.id !== "string" || !isCanonicalUuid(body.id) || typeof body.sector !== "string" || !sectors.includes(body.sector as Sector)) return fail("Elemento non valido.", 400);
    if (body.sector !== context.sectorId) return fail("Questo spazio è associato a un altro settore. Seleziona lo spazio corretto.", 403);
    if (body.type === "job" && typeof body.status === "string" && statuses.includes(body.status as Status)) {
      const { data, error } = await context.admin.from("professional_jobs").update({
        status: body.status, updated_by: context.subject, updated_at: new Date().toISOString(),
      }).eq("id", body.id).eq("organization_id", context.organizationId).eq("sector", body.sector)
        .select("id,status").maybeSingle();
      if (error || !data) return fail("Lavoro non trovato o non aggiornabile.", 404);
      await context.admin.from("audit_events").insert({ organization_id: context.organizationId, actor_subject: context.subject, action: "professional_job_status_updated", resource_type: "professional_job", resource_id: data.id, metadata: { source: "professional_crm" } });
      return NextResponse.json({ job: data }, { headers: noStore });
    }
    return fail("Aggiornamento non supportato.", 400);
  } catch { return fail("Servizio temporaneamente non disponibile.", 503); }
}

export async function DELETE(request: NextRequest) {
  try {
    const context = await resolveContext(request, "appointments:write");
    if ("response" in context) return context.response;
    const id = request.nextUrl.searchParams.get("id") ?? "";
    const type = request.nextUrl.searchParams.get("type") ?? "";
    const sector = request.nextUrl.searchParams.get("sector") ?? "";
    if (!isCanonicalUuid(id) || !sectors.includes(sector as Sector) || !["contact", "job"].includes(type)) return fail("Elemento non valido.", 400);
    if (sector !== context.sectorId) return fail("Questo spazio è associato a un altro settore. Seleziona lo spazio corretto.", 403);
    const table = type === "contact" ? "professional_contacts" : "professional_jobs";
    const { data, error } = await context.admin.from(table).delete().eq("id", id)
      .eq("organization_id", context.organizationId).eq("sector", sector).select("id").maybeSingle();
    if (error || !data) return fail("Elemento non trovato o non eliminabile.", 404);
    await context.admin.from("audit_events").insert({ organization_id: context.organizationId, actor_subject: context.subject, action: type === "contact" ? "professional_contact_deleted" : "professional_job_deleted", resource_type: type === "contact" ? "professional_contact" : "professional_job", resource_id: data.id, metadata: { source: "professional_crm" } });
    return NextResponse.json({ deleted: true }, { headers: noStore });
  } catch { return fail("Servizio temporaneamente non disponibile.", 503); }
}
