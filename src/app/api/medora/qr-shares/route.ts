import { NextRequest, NextResponse } from "next/server";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { randomUUID } from "node:crypto";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { createQrToken, hashQrToken } from "@/server/medora/qr-token";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { isPatientQrReleaseEnabled } from "@/server/medora/patient-qr-release";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { isHealthcareWorkPilotOrganization } from "@/server/medora/sector-boundary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store, max-age=0", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };
const languages = new Set(["it","en","fr","es","de","pt","ro","sq","ar","zh","ru","uk","pl","bn","hi","ur","pa","tr","nl","el","sr","hr","bg","hu","cs","sk","sv","ja","tl","fa"]);

function fail(message: string, status: number, extraHeaders: Record<string, string> = {}) {
  return NextResponse.json({ error: message }, { status, headers: { ...noStore, ...extraHeaders } });
}

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8192) return fail("Accesso richiesto.", 401);

  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  if (!isCanonicalUuid(organizationId)) return fail("Seleziona uno studio valido.", 400);

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return fail("Account Sanità360 non configurato.", 503);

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
    const context = await resolveMedoraRequestContext({ subject: userData.user.id }, organizationId, "qr:create", { listForSubject: async () => records });
    if (!context.ok) return fail("Non hai i permessi per gestire le condivisioni di questo studio.", 403);
    if (!(await isHealthcareWorkPilotOrganization(admin, context.principal.organizationId))) return fail("Le condivisioni paziente sono disponibili soltanto negli spazi sanitari.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return fail("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);

    const { data: documents, error: documentsError } = await admin.from("documents")
      .select("id,department_id,created_at,scan_status")
      .eq("organization_id", context.principal.organizationId)
      .eq("scan_status", "clean")
      .order("created_at", { ascending: false })
      .limit(100);
    if (documentsError || !documents) return fail("Impossibile caricare i documenti verificati.", 503);

    const accessibleDocuments = [];
    for (const document of documents) {
      const access = await requireMedoraResourceDepartmentAccess(
        admin, context.principal.organizationId, document.department_id ?? null, userData.user.id,
      );
      if (access.allowed) accessibleDocuments.push(document);
    }
    const documentIds = accessibleDocuments.map((document) => document.id);
    let versions: Array<{ id: string; document_id: string; language: string; version_number: number; approved_at: string }> = [];
    if (documentIds.length) {
      const { data, error } = await admin.rpc("list_latest_patient_message_versions", {
        p_organization_id: context.principal.organizationId,
        p_document_ids: documentIds,
      });
      if (error || !data) return fail("Impossibile caricare le versioni approvate.", 503);
      versions = data;
    }

    let shareQuery = admin.from("qr_shares")
      .select("id,document_id,department_id,expires_at,consumed_at,revoked_at,patient_session_revoked_at,created_at")
      .eq("organization_id", context.principal.organizationId);
    if (context.principal.role === "professional") {
      shareQuery = shareQuery.eq("created_by", userData.user.id);
    }
    const { data: shares, error: sharesError } = await shareQuery
      .order("created_at", { ascending: false })
      .limit(10);
    if (sharesError || !shares) return fail("Impossibile verificare le condivisioni recenti.", 503);
    const accessibleShares = [];
    for (const share of shares) {
      const access = await requireMedoraResourceDepartmentAccess(
        admin, context.principal.organizationId, share.department_id ?? null, userData.user.id,
      );
      if (access.allowed) accessibleShares.push(share);
    }

    return NextResponse.json({
      releaseEnabled: isPatientQrReleaseEnabled(),
      documents: accessibleDocuments.map((document) => ({
        id: document.id,
        versions: versions.filter((version) => version.document_id === document.id).map((version) => ({
          id: version.id,
          language: version.language,
          versionNumber: version.version_number,
          approvedAt: version.approved_at,
        })),
      })).filter((document) => document.versions.length > 0),
      shares: accessibleShares,
    }, { headers: noStore });
  } catch {
    return fail("Servizio temporaneamente non disponibile.", 503);
  }
}

export async function POST(request: NextRequest) {
  if (!isPatientQrReleaseEnabled()) return fail("La consegna QR al paziente è temporaneamente disabilitata in attesa della verifica indipendente del destinatario e dell’approvazione privacy e sicurezza.", 503);
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8192) return fail("Accesso richiesto.", 401);

  const parsed = await readBoundedJson(request, 4096);
  if (!parsed.ok) return fail(parsed.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", parsed.tooLarge ? 413 : 400);
  const input = parsed.value;
  if (typeof input.organizationId !== "string" || typeof input.documentId !== "string" ||
      typeof input.language !== "string" || !languages.has(input.language) ||
      !isCanonicalUuid(input.organizationId) || !isCanonicalUuid(input.documentId)) {
    return fail("Seleziona un documento e la lingua approvata dal medico.", 400);
  }

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return fail("Account Sanità360 non configurato.", 503);

  try {
    const userClient = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user) return fail("Sessione non valida.", 401);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, db: { schema: "medora" } });
    if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return fail("Sessione revocata o non più attiva.", 401);
    const rateLimit = await consumeMedoraRateLimit(admin, serviceKey, "professional_qr_create", userData.user.id, 3600, 10);
    if (rateLimit === "unavailable") return fail("Protezione delle richieste temporaneamente non disponibile. Riprova.", 503);
    if (rateLimit === "limited") return fail("Hai raggiunto il limite di 10 codici QR per ora. Riprova più tardi.", 429, { "Retry-After": "3600" });
    const { data: memberships, error: membershipError } = await admin.from("memberships")
      .select("organization_id,user_subject,role,status").eq("user_subject", userData.user.id);
    if (membershipError || !memberships) return fail("Impossibile verificare lo studio.", 503);

    const records: MembershipRecord[] = memberships.map((m) => ({
      organizationId: m.organization_id, role: m.role,
      status: m.status === "active" ? "active" : m.status === "suspended" ? "suspended" : "invited",
    }));
    const context = await resolveMedoraRequestContext({ subject: userData.user.id }, input.organizationId, "qr:create", { listForSubject: async () => records });
    if (!context.ok) return fail("Non hai i permessi per condividere documenti in questo studio.", 403);
    if (!(await isHealthcareWorkPilotOrganization(admin, context.principal.organizationId))) return fail("Le condivisioni paziente sono disponibili soltanto negli spazi sanitari.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return fail("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);

    const { data: notice, error: noticeError } = await admin.from("organization_patient_notices")
      .select("version")
      .eq("organization_id", context.principal.organizationId)
      .maybeSingle();
    if (noticeError) return fail("Impossibile verificare l'informativa dello studio.", 503);
    if (!notice || !/^[a-f0-9]{64}$/.test(notice.version)) {
      return fail("Prima di creare un QR, il proprietario o amministratore deve configurare l'informativa dello studio.", 409);
    }

    const { data: document, error: documentError } = await admin.from("documents")
      .select("id,department_id,scan_status").eq("organization_id", context.principal.organizationId).eq("id", input.documentId).maybeSingle();
    if (documentError) return fail("Impossibile verificare il documento.", 503);
    if (!document || document.scan_status !== "clean") return fail("Il documento deve superare tutti i controlli di sicurezza prima della condivisione.", 409);
    const documentAccess = await requireMedoraResourceDepartmentAccess(
      admin, context.principal.organizationId, document.department_id ?? null, userData.user.id,
    );
    if (!documentAccess.allowed) return fail("Documento non accessibile: reparto non autorizzato o controllo non disponibile.", 403);

    const { data: version, error: versionError } = await admin.from("patient_message_versions")
      .select("id,language,version_number")
      .eq("organization_id", context.principal.organizationId)
      .eq("document_id", input.documentId)
      .eq("language", input.language)
      .order("version_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (versionError) return fail("Impossibile verificare il messaggio approvato.", 503);
    if (!version || !languages.has(version.language)) return fail("Non esiste una versione approvata nella lingua scelta dal medico.", 409);

    const qrToken = createQrToken();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const { data: share, error: insertError } = await admin.from("qr_shares").insert({
      id: randomUUID(), organization_id: context.principal.organizationId, department_id: document.department_id ?? null, document_id: input.documentId,
      patient_message_version_id: version.id,
      created_by: userData.user.id, token_sha256: hashQrToken(qrToken), expires_at: expiresAt, max_views: 1, view_count: 0,
    }).select("id,expires_at").single();
    if (insertError || !share) return fail("Non è stato possibile creare il codice. Verifica che il database Sanità360 sia pronto.", 503);

    const { error: auditError } = await admin.from("audit_events").insert({
      organization_id: context.principal.organizationId,
      department_id: document.department_id ?? null,
      actor_subject: userData.user.id,
      action: "patient_qr_created",
      resource_type: "qr_share",
      resource_id: share.id,
      metadata: { language: version.language, max_uses: 1, expires_at: share.expires_at },
    });
    if (auditError) {
      const { error: revokeError } = await admin.from("qr_shares").update({ revoked_at: new Date().toISOString() })
        .eq("organization_id", context.principal.organizationId).eq("id", share.id).is("revoked_at", null);
      if (revokeError) {
        return fail("Registro di sicurezza non disponibile. Il codice non è stato consegnato; lo studio deve verificare la revoca prima di riprovare.", 503);
      }
      return fail("Il registro di sicurezza non è disponibile: il codice è stato revocato e non è stato consegnato.", 503);
    }

    return NextResponse.json({ shareId: share.id, token: qrToken, expiresAt: share.expires_at, maxUses: 1, language: version.language }, { status: 201, headers: noStore });
  } catch {
    return fail("Servizio temporaneamente non disponibile.", 503);
  }
}
