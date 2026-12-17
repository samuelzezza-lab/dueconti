import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { collectSafeDocumentObjectKeys } from "@/server/medora/document-deletion";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "sanita360-private-documents";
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

    const { data: document, error: documentError } = await admin.from("documents")
      .select("id,object_key,extracted_text_key")
      .eq("organization_id", context.principal.organizationId)
      .eq("id", documentId)
      .maybeSingle();
    if (documentError) return jsonError("Impossibile verificare il documento.", 503);
    if (!document) return jsonError("Documento non trovato.", 404);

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

    // Remove private objects before deleting metadata so a failed Storage
    // operation can be retried with all object keys still available.
    if (objectKeys.length > 0) {
      const { error: storageError } = await admin.storage.from(BUCKET).remove(objectKeys);
      if (storageError) return jsonError("Cancellazione dei file privati non completata. I QR sono stati revocati; riprova la cancellazione.", 503);
    }

    const { error: sharesError } = await admin.from("qr_shares")
      .delete()
      .eq("organization_id", context.principal.organizationId)
      .eq("document_id", documentId);
    if (sharesError) return jsonError("File rimossi e QR revocati, ma non è stato possibile completare la pulizia dei riferimenti. Riprova.", 503);

    const { error: versionsDeleteError } = await admin.from("patient_message_versions")
      .delete()
      .eq("organization_id", context.principal.organizationId)
      .eq("document_id", documentId);
    if (versionsDeleteError) return jsonError("File rimossi e QR revocati, ma non è stato possibile completare la pulizia delle versioni. Riprova.", 503);

    const { data: deletedDocument, error: deleteError } = await admin.from("documents")
      .delete()
      .eq("organization_id", context.principal.organizationId)
      .eq("id", documentId)
      .select("id")
      .maybeSingle();
    if (deleteError || !deletedDocument) return jsonError("File rimossi e QR revocati, ma non è stato possibile eliminare il riferimento al documento. Riprova.", 503);

    const { error: completionAuditError } = await admin.from("audit_events").insert({
      organization_id: context.principal.organizationId,
      actor_subject: userData.user.id,
      action: "document_deleted",
      resource_type: "document",
      resource_id: documentId,
      metadata: { linked_versions: versions.length, private_objects: objectKeys.length },
    });
    if (completionAuditError) {
      return jsonError("Documento eliminato e QR revocati, ma il registro finale non è disponibile. Contatta l'amministratore.", 503);
    }

    return NextResponse.json({ ok: true, deleted: true, revokedShares: true }, { headers: noStore });
  } catch {
    return jsonError("Servizio temporaneamente non disponibile. Se il QR era collegato al documento, verifica la revoca prima di riprovare.", 503);
  }
}
