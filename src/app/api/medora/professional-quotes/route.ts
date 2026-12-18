import { NextRequest, NextResponse } from "next/server";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { createClient } from "@supabase/supabase-js";
import { calculateProfessionalQuote, type QuoteLine } from "@/lib/professional-quote";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { getWorkPilotOrganizationSector } from "@/server/medora/sector-boundary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };
const sectors = ["finance", "electric", "plumbing", "legal", "construction", "automotive", "real_estate", "logistics", "hospitality", "hr", "other"] as const;
const statuses = ["draft", "sent", "accepted", "rejected"] as const;
type Sector = typeof sectors[number];
type QuoteStatus = typeof statuses[number];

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
  if (!departmentAccess.allowed) return { response: fail("Preventivi non disponibili per questo reparto finché i record non sono associati a un reparto verificabile.", 403) } as const;
  return { admin, subject: userData.user.id, organizationId: context.principal.organizationId, sectorId: organizationSector.sectorId } as const;
}
function parseQuote(body: Record<string, unknown>) {
  const title = cleanText(body.title, 100);
  const sector = typeof body.sector === "string" && sectors.includes(body.sector as Sector) ? body.sector as Sector : null;
  const contactId = body.contactId === "" || body.contactId == null ? null : typeof body.contactId === "string" ? body.contactId : "invalid";
  const vatRate = typeof body.vatRate === "string" || typeof body.vatRate === "number" ? Number(body.vatRate) : Number.NaN;
  if (!title || !sector || (contactId && !isCanonicalUuid(contactId)) || !Array.isArray(body.lines) || body.lines.length < 1 || body.lines.length > 50) {
    throw new TypeError("Controlla titolo, settore, cliente e voci del preventivo.");
  }
  const lines: QuoteLine[] = body.lines.map((value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new TypeError("Voce del preventivo non valida.");
    const line = value as Record<string, unknown>;
    const description = cleanText(line.description, 160);
    const quantity = typeof line.quantity === "string" || typeof line.quantity === "number" ? Number(line.quantity) : Number.NaN;
    const unitPrice = typeof line.unitPrice === "string" || typeof line.unitPrice === "number" ? Number(line.unitPrice) : Number.NaN;
    if (!description || !Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000 ||
        !Number.isFinite(unitPrice) || unitPrice < 0 || unitPrice > 1_000_000_000) {
      throw new TypeError("Controlla descrizione, quantità e prezzo di ogni voce.");
    }
    return { description, quantity, unitPrice };
  });
  const totals = calculateProfessionalQuote(lines, vatRate);
  if ([totals.subtotal, totals.vat, totals.total, ...totals.lines.map(line => line.total)]
    .some(value => !Number.isFinite(value) || value > 999_999_999_999.99)) {
    throw new RangeError("Il totale del preventivo supera il limite consentito.");
  }
  return { title, sector, contactId, totals };
}
async function audit(admin: any, organizationId: string, subject: string, action: string, id: string, metadata: Record<string, unknown> = {}) {
  await admin.from("audit_events").insert({
    organization_id: organizationId, actor_subject: subject, action,
    resource_type: "professional_quote", resource_id: id, metadata: { source: "professional_quotes", ...metadata },
  });
}
export async function GET(request: NextRequest) {
  try {
    const context = await resolveContext(request, "appointments:read");
    if ("response" in context) return context.response;
    const sector = request.nextUrl.searchParams.get("sector") ?? "";
    if (!sectors.includes(sector as Sector)) return fail("Settore non valido.", 400);
    if (sector !== context.sectorId) return fail("Questo spazio è associato a un altro settore. Seleziona lo spazio corretto.", 403);
    const [quotesResult, versionsResult] = await Promise.all([
      context.admin.from("professional_quotes")
        .select("id,contact_id,sector,title,lines,vat_rate,subtotal,vat,total,currency,status,created_at,updated_at")
        .eq("organization_id", context.organizationId).eq("sector", sector)
        .order("updated_at", { ascending: false }).limit(300),
      context.admin.from("professional_quote_versions")
        .select("quote_id,version_number,snapshot,created_at")
        .eq("organization_id", context.organizationId).eq("sector", sector)
        .order("version_number", { ascending: false }).limit(1500),
    ]);
    if (quotesResult.error || versionsResult.error) return fail("Archivio preventivi non disponibile: verifica le migrazioni 0048–0049.", 503);
    const versionsByQuote = new Map<string, Array<{ version_number: number; snapshot: unknown; created_at: string }>>();
    for (const version of versionsResult.data ?? []) {
      const current = versionsByQuote.get(version.quote_id) ?? [];
      current.push({ version_number: version.version_number, snapshot: version.snapshot, created_at: version.created_at });
      versionsByQuote.set(version.quote_id, current);
    }
    const quotes = (quotesResult.data ?? []).map(quote => ({
      ...quote,
      versions: versionsByQuote.get(quote.id) ?? [],
    }));
    return NextResponse.json({ quotes }, { headers: noStore });
  } catch { return fail("Servizio temporaneamente non disponibile.", 503); }
}
export async function POST(request: NextRequest) {
  try {
    const context = await resolveContext(request, "appointments:write");
    if ("response" in context) return context.response;
    const parsed = await readBoundedJson(request, 32_768);
    if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
    let quote: ReturnType<typeof parseQuote>;
    try { quote = parseQuote(parsed.value); } catch (error) { return fail(error instanceof Error ? error.message : "Preventivo non valido.", 400); }
    if (quote.sector !== context.sectorId) return fail("Questo spazio è associato a un altro settore. Seleziona lo spazio corretto.", 403);
    if (quote.contactId) {
      const { data: contact } = await context.admin.from("professional_contacts").select("id")
        .eq("id", quote.contactId).eq("organization_id", context.organizationId).eq("sector", quote.sector).maybeSingle();
      if (!contact) return fail("Il cliente selezionato non appartiene a questo studio o settore.", 400);
    }
    const { data, error } = await context.admin.from("professional_quotes").insert({
      organization_id: context.organizationId, contact_id: quote.contactId, sector: quote.sector,
      title: quote.title, lines: quote.totals.lines, vat_rate: quote.totals.vatRate,
      subtotal: quote.totals.subtotal, vat: quote.totals.vat, total: quote.totals.total,
      currency: "EUR", status: "draft", created_by: context.subject, updated_by: context.subject,
    }).select("id,contact_id,sector,title,lines,vat_rate,subtotal,vat,total,currency,status,created_at,updated_at").single();
    if (error || !data) return fail("Non è stato possibile salvare il preventivo.", 503);
    await audit(context.admin, context.organizationId, context.subject, "professional_quote_created", data.id);
    return NextResponse.json({ quote: data }, { status: 201, headers: noStore });
  } catch { return fail("Servizio temporaneamente non disponibile.", 503); }
}
export async function PATCH(request: NextRequest) {
  try {
    const context = await resolveContext(request, "appointments:write");
    if ("response" in context) return context.response;
    const parsed = await readBoundedJson(request, 32_768);
    if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
    const body = parsed.value;
    if (typeof body.id !== "string" || !isCanonicalUuid(body.id) || typeof body.sector !== "string" || !sectors.includes(body.sector as Sector)) return fail("Preventivo non valido.", 400);
    if (body.sector !== context.sectorId) return fail("Questo spazio è associato a un altro settore. Seleziona lo spazio corretto.", 403);
    if (body.type === "status") {
      if (typeof body.status !== "string" || !statuses.includes(body.status as QuoteStatus)) return fail("Stato preventivo non valido.", 400);
      const { data, error } = await context.admin.from("professional_quotes").update({
        status: body.status, updated_by: context.subject, updated_at: new Date().toISOString(),
      }).eq("id", body.id).eq("organization_id", context.organizationId).eq("sector", body.sector)
        .select("id,status").maybeSingle();
      if (error || !data) return fail("Preventivo non trovato o non aggiornabile.", 404);
      await audit(context.admin, context.organizationId, context.subject, "professional_quote_status_updated", data.id, { status: data.status });
      return NextResponse.json({ quote: data }, { headers: noStore });
    }
    let quote: ReturnType<typeof parseQuote>;
    try { quote = parseQuote(body); } catch (error) { return fail(error instanceof Error ? error.message : "Preventivo non valido.", 400); }
    if (quote.sector !== body.sector) return fail("Settore non valido.", 400);
    if (quote.contactId) {
      const { data: contact } = await context.admin.from("professional_contacts").select("id")
        .eq("id", quote.contactId).eq("organization_id", context.organizationId).eq("sector", quote.sector).maybeSingle();
      if (!contact) return fail("Il cliente selezionato non appartiene a questo studio o settore.", 400);
    }
    const { data, error } = await context.admin.from("professional_quotes").update({
      contact_id: quote.contactId, title: quote.title, lines: quote.totals.lines,
      vat_rate: quote.totals.vatRate, subtotal: quote.totals.subtotal, vat: quote.totals.vat,
      total: quote.totals.total, status: "draft", updated_by: context.subject, updated_at: new Date().toISOString(),
    }).eq("id", body.id).eq("organization_id", context.organizationId).eq("sector", quote.sector)
      .select("id,contact_id,sector,title,lines,vat_rate,subtotal,vat,total,currency,status,created_at,updated_at").maybeSingle();
    if (error || !data) return fail("Preventivo non trovato o non aggiornabile.", 404);
    await audit(context.admin, context.organizationId, context.subject, "professional_quote_updated", data.id);
    return NextResponse.json({ quote: data }, { headers: noStore });
  } catch { return fail("Servizio temporaneamente non disponibile.", 503); }
}
export async function DELETE(request: NextRequest) {
  try {
    const context = await resolveContext(request, "appointments:write");
    if ("response" in context) return context.response;
    const id = request.nextUrl.searchParams.get("id") ?? "";
    const sector = request.nextUrl.searchParams.get("sector") ?? "";
    if (!isCanonicalUuid(id) || !sectors.includes(sector as Sector)) return fail("Preventivo non valido.", 400);
    if (sector !== context.sectorId) return fail("Questo spazio è associato a un altro settore. Seleziona lo spazio corretto.", 403);
    const { data, error } = await context.admin.from("professional_quotes").delete()
      .eq("id", id).eq("organization_id", context.organizationId).eq("sector", sector).select("id").maybeSingle();
    if (error || !data) return fail("Preventivo non trovato o non eliminabile.", 404);
    await audit(context.admin, context.organizationId, context.subject, "professional_quote_deleted", data.id);
    return NextResponse.json({ deleted: true }, { headers: noStore });
  } catch { return fail("Servizio temporaneamente non disponibile.", 503); }
}
