import { NextRequest, NextResponse } from "next/server";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { collectSafeDocumentObjectKeys, collectSafeQuarantineObjectKeys } from "@/server/medora/document-deletion";
import { completeDocumentDeletion } from "@/server/medora/document-lifecycle";
import { randomUUID } from "node:crypto";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { getWorkPilotOrganizationSector } from "@/server/medora/sector-boundary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "sanita360-private-documents";
const QUARANTINE_BUCKET = "sanita360-document-quarantine";
const noStore = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> },
) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8_192) return jsonError("Accesso richiesto.", 401);

  const { documentId } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(documentId)) {
    return jsonError("Documento non valido.", 400);
  }
  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(organizationId)) {
    return jsonError("Seleziona uno studio valido.", 400);
  }

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return jsonError("Account Sanità360 non configurato.", 503);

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
    if (membershipError || !memberships) return jsonError("Impossibile verificare lo studio.", 503);

    const records: MembershipRecord[] = memberships.map((item) => ({
      organizationId: item.organization_id,
      role: item.role,
      status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
    }));
    const context = await resolveMedoraRequestContext(
      { subject: userData.user.id },
      organizationId,
      "documents:delete",
      { listForSubject: async () => records },
    );
    if (!context.ok) return jsonError("Non hai i permessi per eliminare documenti da questo studio.", 403);
    const organizationSector = await getWorkPilotOrganizationSector(admin, context.principal.organizationId);
    if (!organizationSector.ok || organizationSector.sectorId !== "health") return jsonError("Eliminazione documenti disponibile solo negli spazi sanitari Sanità360.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return jsonError("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);

    const { data: document, error: documentError } = await admin.from("documents")
      .select("id,department_id,object_key,extracted_text_key")
      .eq("organization_id", context.principal.organizationId)
      .eq("id", documentId)
      .maybeSingle();
    if (documentError) return jsonError("Impossibile verificare il documento.", 503);
    if (!document) return jsonError("Documento non trovato.", 404);
    const departmentAccess = await requireMedoraResourceDepartmentAccess(
      admin, context.principal.organizationId, document.department_id ?? null, userData.user.id,
    );
    if (!departmentAccess.allowed) return jsonError("Documento non accessibile: reparto non autorizzato o controllo non disponibile.", 403);

    const { data: versions, error: versionsError } = await admin.from("patient_message_versions")
      .select("id,content_object_key")
      .eq("organization_id", context.principal.organizationId)
      .eq("document_id", documentId)
      .limit(501);
    if (versionsError || !versions) return jsonError("Impossibile verificare le versioni collegate.", 503);
    if (versions.length > 500) return jsonError("Troppe versioni collegate: richiedi una verifica amministrativa prima della cancellazione.", 409);

    const objectKeys = collectSafeDocumentObjectKeys({
      organizationId: context.principal.organizationId,
      documentId,
      documentObjectKey: document.object_key,
      extractedTextKey: document.extracted_text_key,
      versionObjectKeys: versions.map((version) => version.content_object_key),
    });
    if (!objectKeys) return jsonError("Riferimenti ai file non validi: cancellazione bloccata per sicurezza.", 409);

    const now = new Date().toISOString();
    const { error: startAuditError } = await admin.from("audit_events").insert({
      organization_id: context.principal.organizationId,
      department_id: document.department_id ?? null,
      actor_subject: userData.user.id,
      action: "document_deletion_started",
      resource_type: "document",
      resource_id: documentId,
      metadata: { linked_versions: versions.length, private_objects: objectKeys.length },
    });
    if (startAuditError) return jsonError("Registro di sicurezza non disponibile. Il documento non è stato eliminato.", 503);

    // Revoke unused QR codes and claimed patient sessions separately.
    // The database trigger correctly forbids setting session revocation on an
    // unclaimed QR, so never update that column for rows without consumed_at.
    const { error: unusedQrRevokeError } = await admin.from("qr_shares")
      .update({ revoked_at: now })
      .eq("organization_id", context.principal.organizationId)
      .eq("document_id", documentId)
      .is("consumed_at", null)
      .is("revoked_at", null);
    if (unusedQrRevokeError) return jsonError("Non è stato possibile revocare tutte le condivisioni QR. I file sono rimasti intatti.", 503);

    const { error: patientSessionRevokeError } = await admin.from("qr_shares")
      .update({ patient_session_revoked_at: now })
      .eq("organization_id", context.principal.organizationId)
      .eq("document_id", documentId)
      .not("consumed_at", "is", null)
      .is("patient_session_revoked_at", null);
    if (patientSessionRevokeError) return jsonError("Non è stato possibile interrompere tutte le sessioni paziente. I file sono rimasti intatti.", 503);

    // Keep an immutable, minimal tombstone outside database/Storage backup exports.
    // If ledger persistence fails, retain DB metadata so this operation can be retried.
    const deletion = await completeDocumentDeletion({
      removeStorage: async () => {
        if (objectKeys.length > 0) {
          const { error } = await admin.storage.from(BUCKET).remove(objectKeys);
          if (error) return false;
        }

        // A crash during upload/scan can leave a quarantine copy with no DB row.
        // Remove every direct object in this document's private quarantine folder too.
        const prefix = context.principal.organizationId + "/" + documentId;
        const quarantineKeys: string[] = [];
        for (let offset = 0; ; offset += 100) {
          const { data, error: listError } = await admin.storage.from(QUARANTINE_BUCKET)
            .list(prefix, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });
          if (listError || !data) return false;
          const pageKeys = collectSafeQuarantineObjectKeys({
            organizationId: context.principal.organizationId,
            documentId,
            entries: data.map((item) => ({ name: item.name, id: item.id })),
          });
          if (!pageKeys || quarantineKeys.length + pageKeys.length > 500) return false;
          quarantineKeys.push(...pageKeys);
          if (data.length < 100) break;
        }
        if (quarantineKeys.length > 0) {
          const { error: quarantineError } = await admin.storage.from(QUARANTINE_BUCKET).remove(quarantineKeys);
          if (quarantineError) return false;
        }
        return true;
      },
      writeTombstone: async () => {
        const tombstoneKey = `v1/${context.principal.organizationId}/${documentId}/${randomUUID()}.json`;
        const payload = new TextEncoder().encode(JSON.stringify({
          schemaVersion: 1,
          organizationId: context.principal.organizationId,
          documentId,
          deletedAt: now,
        }));
        const { error } = await admin.storage.from("sanita360-deletion-ledger").upload(tombstoneKey, payload, {
          contentType: "application/json",
          cacheControl: "0",
          upsert: false,
        });
        return !error;
      },
      finalizeDatabase: async () => {
        const { data, error } = await admin.rpc("complete_document_deletion", {
          p_organization_id: context.principal.organizationId,
          p_document_id: documentId,
          p_actor_subject: userData.user.id,
          p_linked_versions: versions.length,
          p_private_objects: objectKeys.length,
        });
        return !error && data === true;
      },
    });

    if (deletion === "storage_failed") return jsonError("Cancellazione dei file privati non completata. I QR sono stati revocati; riprova la cancellazione.", 503);
    if (deletion === "ledger_failed") return jsonError("I file sono stati rimossi ma non è stato possibile registrare la cancellazione sicura. I dati restano bloccati: riprova.", 503);
    if (deletion === "database_failed") return jsonError("File rimossi e cancellazione registrata in modo permanente; finalizzazione database non riuscita. Riprova o contatta l'amministratore.", 503);

    return NextResponse.json({ ok: true, deleted: true, revokedShares: true }, { headers: noStore });
  } catch {
    return jsonError("Servizio temporaneamente non disponibile. Se il QR era collegato al documento, verifica la revoca prima di riprovare.", 503);
  }
}
