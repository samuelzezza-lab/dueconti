import { createHash, randomUUID } from "node:crypto";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { isHealthcareWorkPilotOrganization } from "@/server/medora/sector-boundary";
import { cleanupMedoraUploadArtifacts } from "@/server/medora/document-upload-lifecycle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64 * 1024;
const MAX_CONTENT_CHARS = 20_000;
const BUCKET = "sanita360-private-documents";
const languages = new Set([
  "it", "en", "fr", "es", "de", "pt", "ro", "sq", "ar", "zh",
  "ru", "uk", "pl", "bn", "hi", "ur", "pa", "tr", "nl", "el",
  "sr", "hr", "bg", "hu", "cs", "sk", "sv", "ja", "tl", "fa",
]);
const noStore = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}


export async function POST(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8_192) return jsonError("Accesso richiesto.", 401);

  const body = await readBoundedJson(request, MAX_BODY_BYTES);
  if (!body.ok) return jsonError(body.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", body.tooLarge ? 413 : 400);
  const input = body.value;
  if (typeof input.organizationId !== "string" ||
      !isCanonicalUuid(input.organizationId) ||
      typeof input.documentId !== "string" ||
      !isCanonicalUuid(input.documentId) ||
      typeof input.language !== "string" || !languages.has(input.language) ||
      typeof input.content !== "string" || !input.content.trim() ||
      input.content.length > MAX_CONTENT_CHARS || input.humanApproved !== true) {
    return jsonError("Per salvare una versione paziente devi confermare l'approvazione e verificare lingua, documento e testo.", 400);
  }
  const approvedContent = input.content.trim();
  const bytes = new TextEncoder().encode(approvedContent);
  if (bytes.byteLength > 80 * 1024) return jsonError("Il testo approvato supera il limite consentito.", 413);

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return jsonError("Account Sanità360 non ancora configurato.", 503);

  let contentObjectKey: string | null = null;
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
    if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return jsonError("Sessione revocata o non più attiva.", 401);
    const { data: memberships, error: membershipError } = await admin.from("memberships")
      .select("organization_id,user_subject,role,status")
      .eq("user_subject", userData.user.id);
    if (membershipError || !memberships) return jsonError("Impossibile verificare le autorizzazioni dello studio.", 503);

    const records: MembershipRecord[] = memberships.map((item) => ({
      organizationId: item.organization_id,
      role: item.role,
      status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
    }));
    const context = await resolveMedoraRequestContext(
      { subject: userData.user.id },
      input.organizationId,
      "qr:create",
      { listForSubject: async () => records },
    );
    if (!context.ok) return jsonError("Solo un professionista autorizzato può approvare una versione paziente.", 403);
    if (!(await isHealthcareWorkPilotOrganization(admin, context.principal.organizationId))) return jsonError("Le versioni paziente sono disponibili soltanto negli spazi sanitari.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return jsonError("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);

    const { data: document, error: documentError } = await admin.from("documents")
      .select("id,organization_id,department_id,scan_status,extraction_status")
      .eq("id", input.documentId)
      .eq("organization_id", context.principal.organizationId)
      .maybeSingle();
    if (documentError) return jsonError("Impossibile verificare il documento.", 503);
    if (!document || document.scan_status !== "clean" || document.extraction_status !== "completed") {
      return jsonError("Il documento deve superare antivirus ed estrazione prima dell'approvazione.", 409);
    }

    const departmentAccess = await requireMedoraResourceDepartmentAccess(
      admin, context.principal.organizationId, document.department_id ?? null, userData.user.id,
    );
    if (!departmentAccess.allowed) return jsonError("Documento non accessibile: reparto non autorizzato o controllo non disponibile.", 403);

    const sha256 = createHash("sha256").update(bytes).digest("hex");
    contentObjectKey = `${context.principal.organizationId}/${document.id}/patient-messages/${input.language}/${randomUUID()}.txt`;
    const { error: uploadError } = await admin.storage.from(BUCKET).upload(
      contentObjectKey,
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
      { contentType: "text/plain; charset=utf-8", cacheControl: "0", upsert: false },
    );
    if (uploadError) return jsonError("Non è stato possibile archiviare la versione approvata in area privata.", 503);

    const { data: version, error: versionError } = await admin.rpc("create_patient_message_version", {
      p_organization_id: context.principal.organizationId,
      p_document_id: document.id,
      p_language: input.language,
      p_content_object_key: contentObjectKey,
      p_content_sha256: sha256,
      p_approved_by: userData.user.id,
    });
    if (versionError || !Array.isArray(version) || !version[0]?.id) {
      const cleanupOk = await cleanupMedoraUploadArtifacts({
        privateKeys: [contentObjectKey],
        remove: async (bucket, keys) => {
          const { error } = await admin.storage.from(bucket).remove([...keys]);
          return !error;
        },
      });
      contentObjectKey = null;
      return cleanupOk
        ? jsonError("Non è stato possibile registrare la versione approvata. Nessun QR è stato creato e il file temporaneo è stato rimosso.", 503)
        : jsonError("Registrazione non riuscita. Nessun QR è stato creato; la pulizia del file temporaneo deve essere verificata dall'amministratore.", 503);
    }

    return NextResponse.json({
      id: version[0].id,
      language: input.language,
      versionNumber: version[0].version_number,
      approvedAt: version[0].approved_at,
      humanApproved: true,
    }, { headers: noStore });
  } catch {
    if (contentObjectKey) {
      try {
        const admin = createClient(url, serviceKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          db: { schema: "medora" },
        });
        await cleanupMedoraUploadArtifacts({
          privateKeys: [contentObjectKey],
          remove: async (bucket, keys) => {
            const { error } = await admin.storage.from(bucket).remove([...keys]);
            return !error;
          },
        });
      } catch {
        // Never expose storage details or patient content in an error response.
      }
    }
    return jsonError("Servizio di approvazione temporaneamente non disponibile.", 503);
  }
}
