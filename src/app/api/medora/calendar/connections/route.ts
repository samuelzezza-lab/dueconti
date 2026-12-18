import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { isHealthcareWorkPilotOrganization } from "@/server/medora/sector-boundary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer" };

async function authorize(request: NextRequest) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token || token.length > 8192) return { error: "Accesso richiesto.", status: 401 as const };
  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return { error: "Servizio agenda non configurato.", status: 503 as const };
  const userClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return { error: "Sessione non valida.", status: 401 as const };
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, db: { schema: "medora" } });
  if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return { error: "Sessione revocata o non più attiva.", status: 401 as const };
  return { admin, user: userData.user, token, url, anonKey, serviceKey };
}

export async function GET(request: NextRequest) {
  const auth = await authorize(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  if (!isCanonicalUuid(organizationId)) return NextResponse.json({ error: "Studio non valido." }, { status: 400, headers: noStore });
  const { data: memberships, error: membershipError } = await auth.admin.from("memberships")
    .select("organization_id,user_subject,role,status").eq("user_subject", auth.user.id);
  if (membershipError || !memberships) return NextResponse.json({ error: "Impossibile verificare lo studio." }, { status: 503, headers: noStore });
  const records: MembershipRecord[] = memberships.map((m) => ({
    organizationId: m.organization_id, role: m.role,
    status: m.status === "active" ? "active" : m.status === "suspended" ? "suspended" : "invited",
  }));
  const context = await resolveMedoraRequestContext({ subject: auth.user.id }, organizationId, "appointments:read", { listForSubject: async () => records });
  if (!context.ok) return NextResponse.json({ error: "Studio non accessibile." }, { status: 403, headers: noStore });
  if (!(await isHealthcareWorkPilotOrganization(auth.admin, context.principal.organizationId))) return NextResponse.json({ error: "Questa agenda è disponibile soltanto negli spazi sanitari." }, { status: 403, headers: noStore });
  if (!(await requireMedoraMfaForOrganization(auth.admin, context.principal.organizationId, auth.user.id, auth.token))) return NextResponse.json({ error: "È richiesta una sessione con autenticazione a più fattori per questo studio." }, { status: 403, headers: noStore });
  const departmentAccess = await requireMedoraResourceDepartmentAccess(auth.admin, organizationId, null, auth.user.id);
  if (!departmentAccess.allowed) return NextResponse.json({ error: "Calendari non disponibili per questo reparto finché collegamenti e disponibilità non sono associati a un reparto verificabile." }, { status: 403, headers: noStore });
  if (!["owner", "admin", "professional"].includes(context.principal.role)) {
    const { data: busySlots, error: busyError } = await auth.admin.from("calendar_busy_slots")
      .select("id,professional_subject,starts_at,ends_at").eq("organization_id", organizationId)
      .gte("starts_at", new Date().toISOString()).lt("starts_at", new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString())
      .order("starts_at", { ascending: true }).limit(1000);
    if (busyError) return NextResponse.json({ error: "Impossibile leggere le disponibilità esterne." }, { status: 503, headers: noStore });
    return NextResponse.json({ connections: [], busySlots: busySlots ?? [] }, { headers: noStore });
  }
  let query = auth.admin.from("calendar_connections")
    .select("id,provider,professional_subject,external_account_label,status,last_synced_at,created_at")
    .eq("organization_id", organizationId).neq("status", "disconnected");
  if (context.principal.role === "professional") query = query.eq("professional_subject", auth.user.id);
  const { data, error } = await query.order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: "Impossibile leggere i calendari collegati." }, { status: 503, headers: noStore });
  const from = new Date();
  const to = new Date(from.getTime() + 60 * 24 * 60 * 60 * 1000);
  let busyQuery = auth.admin.from("calendar_busy_slots")
    .select("id,professional_subject,starts_at,ends_at")
    .eq("organization_id", organizationId)
    .gte("starts_at", from.toISOString())
    .lt("starts_at", to.toISOString());
  if (context.principal.role === "professional") busyQuery = busyQuery.eq("professional_subject", auth.user.id);
  const { data: busySlots, error: busyError } = await busyQuery.order("starts_at", { ascending: true }).limit(1000);
  if (busyError) return NextResponse.json({ error: "Impossibile leggere le disponibilità esterne." }, { status: 503, headers: noStore });
  return NextResponse.json({ connections: data ?? [], busySlots: busySlots ?? [] }, { headers: noStore });
}

export async function DELETE(request: NextRequest) {
  const auth = await authorize(request);
  if ("error" in auth) return NextResponse.json({ error: auth.error }, { status: auth.status, headers: noStore });
  const parsed = await readBoundedJson(request, 2_048);
  if (!parsed.ok) return NextResponse.json(
    { error: parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida." },
    { status: parsed.tooLarge ? 413 : 400, headers: noStore },
  );
  const input = parsed.value;
  if (typeof input.organizationId !== "string" || typeof input.connectionId !== "string" ||
      !isCanonicalUuid(input.organizationId) || !isCanonicalUuid(input.connectionId)) {
    return NextResponse.json({ error: "Seleziona un collegamento valido." }, { status: 400, headers: noStore });
  }
  const { data: memberships, error: membershipError } = await auth.admin.from("memberships")
    .select("organization_id,user_subject,role,status").eq("user_subject", auth.user.id);
  if (membershipError || !memberships) return NextResponse.json({ error: "Impossibile verificare lo studio." }, { status: 503, headers: noStore });
  const records: MembershipRecord[] = memberships.map((m) => ({
    organizationId: m.organization_id, role: m.role,
    status: m.status === "active" ? "active" : m.status === "suspended" ? "suspended" : "invited",
  }));
  const context = await resolveMedoraRequestContext({ subject: auth.user.id }, input.organizationId, "appointments:write", { listForSubject: async () => records });
  if (!context.ok || !["owner", "admin", "professional"].includes(context.principal.role)) return NextResponse.json({ error: "Non hai i permessi per modificare i collegamenti." }, { status: 403, headers: noStore });
  if (!(await isHealthcareWorkPilotOrganization(auth.admin, context.principal.organizationId))) return NextResponse.json({ error: "Questa agenda è disponibile soltanto negli spazi sanitari." }, { status: 403, headers: noStore });
  if (!(await requireMedoraMfaForOrganization(auth.admin, context.principal.organizationId, auth.user.id, auth.token))) return NextResponse.json({ error: "È richiesta una sessione con autenticazione a più fattori per questo studio." }, { status: 403, headers: noStore });
  const departmentAccess = await requireMedoraResourceDepartmentAccess(auth.admin, input.organizationId, null, auth.user.id);
  if (!departmentAccess.allowed) return NextResponse.json({ error: "Scollegamento sospeso: il calendario non è associato a un reparto verificabile." }, { status: 403, headers: noStore });
  const { data: disconnected, error: disconnectError } = await auth.admin.rpc("disconnect_calendar_connection", {
    p_organization_id: input.organizationId,
    p_connection_id: input.connectionId,
    p_actor_subject: auth.user.id,
  });
  if (disconnectError?.code === "42501") {
    return NextResponse.json({ error: "Non hai i permessi per scollegare questo calendario." }, { status: 403, headers: noStore });
  }
  if (disconnectError || !Array.isArray(disconnected) || disconnected[0]?.disconnected !== true) {
    return NextResponse.json({ error: "Collegamento non trovato o non autorizzato." }, { status: 404, headers: noStore });
  }
  return NextResponse.json({ ok: true }, { headers: noStore });
}
