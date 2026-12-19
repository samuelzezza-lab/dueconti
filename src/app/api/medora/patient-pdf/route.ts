import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { isHealthcareWorkPilotOrganization } from "@/server/medora/sector-boundary";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";
import { cleanupMedoraUploadArtifacts } from "@/server/medora/document-upload-lifecycle";
import { isSafePatientMessageObjectKey } from "@/server/medora/patient-qr-message";
import { decodeStrictUtf8 } from "@/server/medora/strict-utf8";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "sanita360-private-documents";
const MAX_CONTENT_CHARS = 20_000;
const MAX_CONTENT_BYTES = 80 * 1024;
const languages = new Set(["it","en","fr","es","de","pt","ro","sq","ar","zh","ru","uk","pl","bn","hi","ur","pa","tr","nl","el","sr","hr","bg","hu","cs","sk","sv","ja","tl","fa"]);
const noStore = { "Cache-Control": "no-store, max-age=0", "Pragma": "no-cache", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'" };

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

async function authorize(request: NextRequest, organizationId: string) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8192) return { error: fail("Accesso richiesto.", 401) } as const;

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return { error: fail("Account Sanità360 non configurato.", 503) } as const;

  const userClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return { error: fail("Sessione non valida.", 401) } as const;

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: "medora" },
  });
  if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return { error: fail("Sessione revocata o non più attiva.", 401) } as const;

  const { data: memberships, error: membershipError } = await admin.from("memberships")
    .select("organization_id,user_subject,role,status").eq("user_subject", userData.user.id);
  if (membershipError || !memberships) return { error: fail("Impossibile verificare lo studio.", 503) } as const;

  const records: MembershipRecord[] = memberships.map((m) => ({
    organizationId: m.organization_id,
    role: m.role,
    status: m.status === "active" ? "active" : m.status === "suspended" ? "suspended" : "invited",
  }));
  const context = await resolveMedoraRequestContext(
    { subject: userData.user.id },
    organizationId,
    "documents:patient_pdf",
    { listForSubject: async () => records },
  );
  if (!context.ok) return { error: fail("Non hai i permessi per approvare o esportare copie paziente in questo studio.", 403) } as const;
  if (!(await isHealthcareWorkPilotOrganization(admin, context.principal.organizationId))) return { error: fail("Funzione disponibile soltanto negli spazi sanitari.", 403) } as const;
  if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return { error: fail("È richiesta una sessione con autenticazione a più fattori.", 403) } as const;

  return { admin, userId: userData.user.id, organizationId: context.principal.organizationId, token, serviceKey } as const;
}

export async function GET(request: NextRequest) {
  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  if (!isCanonicalUuid(organizationId)) return fail("Seleziona uno studio valido.", 400);

  try {
    const auth = await authorize(request, organizationId);
    if ("error" in auth) return auth.error;
    const { admin, userId } = auth;
    const versionId = request.nextUrl.searchParams.get("versionId");

    if (versionId) {
      if (!isCanonicalUuid(versionId)) return fail("Versione documento non valida.", 400);
      const rate = await consumeMedoraRateLimit(admin, auth.serviceKey, "patient_pdf_export", userId, 3600, 30);
      if (rate === "unavailable") return fail("Protezione esportazione temporaneamente non disponibile.", 503);
      if (rate === "limited") return NextResponse.json({ error: "Hai raggiunto il limite orario di esportazione. Riprova più tardi." }, { status: 429, headers: { ...noStore, "Retry-After": "3600" } });

      const { data: version, error: versionError } = await admin.from("patient_message_versions")
        .select("id,organization_id,document_id,language,version_number,content_object_key,content_sha256,approved_by,approved_at")
        .eq("id", versionId)
        .eq("organization_id", auth.organizationId)
        .maybeSingle();
      if (versionError) return fail("Impossibile verificare la versione approvata.", 503);
      if (!version || typeof version.content_object_key !== "string" ||
          typeof version.content_sha256 !== "string" || !/^[a-f0-9]{64}$/.test(version.content_sha256) ||
          typeof version.approved_by !== "string" || !version.approved_by || typeof version.approved_at !== "string" ||
          !languages.has(version.language) ||
          !isSafePatientMessageObjectKey(version.content_object_key, version.language) ||
          !version.content_object_key.startsWith(auth.organizationId + "/" + version.document_id + "/")) {
        return fail("Versione approvata non disponibile.", 404);
      }

      const { data: document, error: documentError } = await admin.from("documents")
        .select("id,department_id,scan_status,extraction_status")
        .eq("id", version.document_id)
        .eq("organization_id", auth.organizationId)
        .maybeSingle();
      if (documentError) return fail("Impossibile verificare il documento originale.", 503);
      if (!document || document.scan_status !== "clean" || document.extraction_status !== "completed") return fail("Documento originale non più idoneo all'esportazione.", 409);
      const department = await requireMedoraResourceDepartmentAccess(admin, auth.organizationId, document.department_id ?? null, userId);
      if (!department.allowed) return fail("Documento non accessibile: reparto non autorizzato o controllo non disponibile.", 403);

      const { data: file, error: downloadError } = await admin.storage.from(BUCKET).download(version.content_object_key);
      if (downloadError || !file || file.size < 1 || file.size > MAX_CONTENT_BYTES) return fail("Contenuto approvato non disponibile.", 503);
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (bytes.byteLength < 1 || bytes.byteLength > MAX_CONTENT_BYTES) return fail("Contenuto approvato non valido.", 413);
      const content = decodeStrictUtf8(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
      if (!content || createHash("sha256").update(bytes).digest("hex") !== version.content_sha256) return fail("Verifica integrità del contenuto non riuscita.", 409);

      const { error: auditError } = await admin.from("audit_events").insert({
        organization_id: auth.organizationId,
        department_id: document.department_id ?? null,
        actor_subject: userId,
        action: "patient_pdf_export",
        resource_type: "patient_message_version",
        resource_id: version.id,
        metadata: { language: version.language, version_number: version.version_number, content_bytes: bytes.byteLength },
      });
      if (auditError) return fail("Registro di sicurezza non disponibile. L'esportazione è stata bloccata.", 503);

      return NextResponse.json({
        versionId: version.id,
        documentId: version.document_id,
        language: version.language,
        versionNumber: version.version_number,
        approvedAt: version.approved_at,
        text: content,
        humanApproved: true,
      }, { headers: noStore });
    }

    const { data: documents, error: documentsError } = await admin.from("documents")
      .select("id,department_id,created_at,scan_status,extraction_status")
      .eq("organization_id", auth.organizationId)
      .eq("scan_status", "clean")
      .eq("extraction_status", "completed")
      .order("created_at", { ascending: false })
      .limit(100);
    if (documentsError || !documents) return fail("Impossibile caricare i documenti verificati.", 503);

    const accessible = [];
    for (const document of documents) {
      const department = await requireMedoraResourceDepartmentAccess(admin, auth.organizationId, document.department_id ?? null, userId);
      if (department.allowed) accessible.push(document);
    }
    const ids = accessible.map((document) => document.id);
    let versions: Array<{ id: string; document_id: string; language: string; version_number: number; approved_at: string }> = [];
    if (ids.length) {
      const { data, error } = await admin.rpc("list_latest_patient_message_versions", {
        p_organization_id: auth.organizationId,
        p_document_ids: ids,
      });
      if (error || !data) return fail("Impossibile caricare le versioni approvate.", 503);
      versions = data;
    }

    return NextResponse.json({
      documents: accessible.map((document) => ({
        id: document.id,
        createdAt: document.created_at,
        versions: versions.filter((version) => version.document_id === document.id).map((version) => ({
          id: version.id,
          language: version.language,
          versionNumber: version.version_number,
          approvedAt: version.approved_at,
        })),
      })),
    }, { headers: noStore });
  } catch {
    return fail("Servizio temporaneamente non disponibile.", 503);
  }
}

export async function POST(request: NextRequest) {
  const body = await readBoundedJson(request, 64 * 1024);
  if (!body.ok) return fail(body.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", body.tooLarge ? 413 : 400);
  const input = body.value;
  if (typeof input.organizationId !== "string" || !isCanonicalUuid(input.organizationId) ||
      typeof input.documentId !== "string" || !isCanonicalUuid(input.documentId) ||
      typeof input.language !== "string" || !languages.has(input.language) ||
      typeof input.content !== "string" || !input.content.trim() ||
      input.content.length > MAX_CONTENT_CHARS || input.humanApproved !== true) {
    return fail("Per approvare la copia paziente devi confermare la revisione e verificare documento, lingua e testo.", 400);
  }
  const content = input.content.trim();
  const bytes = new TextEncoder().encode(content);
  if (bytes.byteLength > MAX_CONTENT_BYTES) return fail("Il testo supera il limite consentito.", 413);

  let objectKey: string | null = null;
  try {
    const auth = await authorize(request, input.organizationId);
    if ("error" in auth) return auth.error;
    const rate = await consumeMedoraRateLimit(auth.admin, auth.serviceKey, "patient_pdf_approval", auth.userId, 3600, 20);
    if (rate === "unavailable") return fail("Protezione approvazioni temporaneamente non disponibile.", 503);
    if (rate === "limited") return NextResponse.json({ error: "Hai raggiunto il limite orario di approvazioni. Riprova più tardi." }, { status: 429, headers: { ...noStore, "Retry-After": "3600" } });

    const { data: document, error: documentError } = await auth.admin.from("documents")
      .select("id,department_id,scan_status,extraction_status")
      .eq("id", input.documentId)
      .eq("organization_id", auth.organizationId)
      .maybeSingle();
    if (documentError) return fail("Impossibile verificare il documento originale.", 503);
    if (!document || document.scan_status !== "clean" || document.extraction_status !== "completed") return fail("Il documento deve superare antivirus ed estrazione prima dell'approvazione.", 409);
    const department = await requireMedoraResourceDepartmentAccess(auth.admin, auth.organizationId, document.department_id ?? null, auth.userId);
    if (!department.allowed) return fail("Documento non accessibile: reparto non autorizzato o controllo non disponibile.", 403);

    const digest = createHash("sha256").update(bytes).digest("hex");
    objectKey = `${auth.organizationId}/${document.id}/patient-messages/${input.language}/${randomUUID()}.txt`;
    const { error: uploadError } = await auth.admin.storage.from(BUCKET).upload(
      objectKey,
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
      { contentType: "text/plain; charset=utf-8", cacheControl: "0", upsert: false },
    );
    if (uploadError) return fail("Non è stato possibile archiviare la copia approvata in area privata.", 503);

    const { error: auditError } = await auth.admin.from("audit_events").insert({
      organization_id: auth.organizationId,
      department_id: document.department_id ?? null,
      actor_subject: auth.userId,
      action: "patient_pdf_approval_requested",
      resource_type: "document",
      resource_id: document.id,
      metadata: { language: input.language, content_bytes: bytes.byteLength, content_sha256: digest },
    });
    if (auditError) {
      await cleanupMedoraUploadArtifacts({ privateKeys: [objectKey], remove: async (bucket, keys) => {
        const { error } = await auth.admin.storage.from(bucket).remove([...keys]);
        return !error;
      }});
      objectKey = null;
      return fail("Registro di sicurezza non disponibile. L'approvazione è stata bloccata.", 503);
    }

    const { data: created, error: createError } = await auth.admin.rpc("create_patient_message_version", {
      p_organization_id: auth.organizationId,
      p_document_id: document.id,
      p_language: input.language,
      p_content_object_key: objectKey,
      p_content_sha256: digest,
      p_approved_by: auth.userId,
    });
    if (createError || !Array.isArray(created) || !created[0]?.id) {
      const cleaned = await cleanupMedoraUploadArtifacts({ privateKeys: [objectKey], remove: async (bucket, keys) => {
        const { error } = await auth.admin.storage.from(bucket).remove([...keys]);
        return !error;
      }});
      objectKey = null;
      return fail(cleaned ? "Non è stato possibile registrare la versione approvata." : "Registrazione non riuscita; la pulizia del file temporaneo deve essere verificata dall'amministratore.", 503);
    }
    objectKey = null;
    return NextResponse.json({
      id: created[0].id,
      language: input.language,
      versionNumber: created[0].version_number,
      approvedAt: created[0].approved_at,
      humanApproved: true,
    }, { headers: noStore });
  } catch {
    if (objectKey) {
      try {
        const url = process.env.MEDORA_SUPABASE_URL;
        const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
        if (url && serviceKey) {
          const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false }, db: { schema: "medora" } });
          await cleanupMedoraUploadArtifacts({ privateKeys: [objectKey], remove: async (bucket, keys) => {
            const { error } = await admin.storage.from(bucket).remove([...keys]);
            return !error;
          }});
        }
      } catch {}
    }
    return fail("Servizio di approvazione temporaneamente non disponibile.", 503);
  }
}
