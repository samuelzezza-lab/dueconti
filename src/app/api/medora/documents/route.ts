import { createHash, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { detectMedoraUploadType } from "@/server/medora/file-validation";
import { isMedoraScannerConfigured, scanMedoraDocument } from "@/server/medora/document-scanner";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_FILE_BYTES + 64 * 1024;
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

async function readBoundedBody(request: NextRequest): Promise<Uint8Array | null> {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_REQUEST_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export async function GET() {
  const available = process.env.MEDORA_DOCUMENT_UPLOAD_ENABLED === "true" &&
    isMedoraScannerConfigured(process.env);
  return NextResponse.json({ available }, { headers: noStore });
}

export async function POST(request: NextRequest) {
  // Storage is deliberately opt-in and remains disabled until the dedicated
  // project, private bucket, malware scanning and compliance gates are ready.
  if (process.env.MEDORA_DOCUMENT_UPLOAD_ENABLED !== "true") {
    return jsonError("Archiviazione documenti non ancora attivata.", 503);
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > MAX_REQUEST_BYTES) {
    return jsonError("Il file supera il limite di 15 MB.", 413);
  }

  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8_192) return jsonError("Accesso richiesto.", 401);

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) {
    return jsonError("Account Sanità360 non ancora configurato.", 503);
  }

  const boundedBody = await readBoundedBody(request);
  if (!boundedBody) return jsonError("Il caricamento supera il limite consentito.", 413);

  let form: FormData;
  try {
    const boundedBuffer = boundedBody.buffer.slice(
      boundedBody.byteOffset,
      boundedBody.byteOffset + boundedBody.byteLength,
    ) as ArrayBuffer;
    const boundedRequest = new Request(request.url, {
      method: "POST",
      headers: request.headers,
      body: boundedBuffer,
    });
    form = await boundedRequest.formData();
  } catch {
    return jsonError("Caricamento non valido.", 400);
  }

  const organizationId = form.get("organizationId");
  const file = form.get("file");
  if (typeof organizationId !== "string" || !organizationId.trim() ||
      !(file instanceof File)) {
    return jsonError("Seleziona lo studio e un file da caricare.", 400);
  }
  if (file.size < 1 || file.size > MAX_FILE_BYTES) {
    return jsonError("Il file deve avere una dimensione massima di 15 MB.", 413);
  }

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
  const { data: memberships, error: membershipError } = await admin
    .from("memberships")
    .select("organization_id,user_subject,role,status")
    .eq("user_subject", userData.user.id);

  if (membershipError || !memberships) {
    return jsonError("Impossibile verificare le autorizzazioni dello studio.", 503);
  }

  const membershipRecords: MembershipRecord[] = memberships.map((item) => ({
    organizationId: item.organization_id,
    role: item.role,
    status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
  }));
  const context = await resolveMedoraRequestContext(
    { subject: userData.user.id },
    organizationId,
    "documents:upload",
    { listForSubject: async () => membershipRecords },
  );
  if (!context.ok) return jsonError("Non hai i permessi per caricare documenti in questo studio.", 403);

  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return jsonError("Impossibile leggere il file selezionato.", 400);
  }
  if (bytes.byteLength !== file.size || bytes.byteLength > MAX_FILE_BYTES) {
    return jsonError("Dimensione del file non valida.", 400);
  }

  const mediaType = detectMedoraUploadType(bytes);
  // Office ZIP/OLE packages require a hardened archive parser to inspect
  // entries and expansion ratios. Do not accept them based on magic bytes only.
  const allowedTypes = new Set([
    "application/pdf", "text/plain", "application/rtf",
    "image/jpeg", "image/png", "image/webp", "image/heic",
    "image/heif", "image/avif", "image/tiff",
  ]);
  if (!mediaType || !allowedTypes.has(mediaType)) {
    return jsonError("Formato non supportato o non verificabile in sicurezza. Per ora usa PDF, immagini o testo.", 415);
  }

  const documentId = randomUUID();
  const objectKey = `${context.principal.organizationId}/${documentId}/${randomUUID()}`;
  const quarantineKey = `${context.principal.organizationId}/${documentId}/${randomUUID()}`;
  const checksum = createHash("sha256").update(bytes).digest("hex");
  const fileBody = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

  const { error: quarantineError } = await admin.storage
    .from(QUARANTINE_BUCKET)
    .upload(quarantineKey, fileBody, {
      contentType: mediaType,
      cacheControl: "0",
      upsert: false,
    });
  if (quarantineError) return jsonError("Area privata di quarantena non disponibile. Il file non è stato elaborato.", 503);

  const scan = await scanMedoraDocument(bytes, mediaType, checksum, process.env);
  if (!scan.ok) {
    await admin.storage.from(QUARANTINE_BUCKET).remove([quarantineKey]);
    if (scan.reason === "infected") return jsonError("Il file non ha superato il controllo antivirus e non è stato archiviato.", 422);
    return jsonError("Controllo antivirus non disponibile o non aggiornato. Il file non è stato accettato: riprova più tardi.", 503);
  }

  const { error: storageError } = await admin.storage
    .from(BUCKET)
    .upload(objectKey, fileBody, {
      contentType: mediaType,
      cacheControl: "0",
      upsert: false,
    });
  if (storageError) {
    await admin.storage.from(QUARANTINE_BUCKET).remove([quarantineKey]);
    return jsonError("Archiviazione privata non disponibile. Riprova più tardi.", 503);
  }

  const { error: quarantineRemovalError } = await admin.storage
    .from(QUARANTINE_BUCKET)
    .remove([quarantineKey]);
  if (quarantineRemovalError) {
    await admin.storage.from(BUCKET).remove([objectKey]);
    return jsonError("Non è stato possibile svuotare la quarantena. Il documento non è stato attivato.", 503);
  }

  const { error: metadataError } = await admin
    .from("documents")
    .insert({
      id: documentId,
      organization_id: context.principal.organizationId,
      uploaded_by: userData.user.id,
      object_key: objectKey,
      detected_media_type: mediaType,
      byte_size: bytes.byteLength,
      content_sha256: checksum,
      scan_status: "pending",
    });

  if (metadataError) {
    await admin.storage.from(BUCKET).remove([objectKey]);
    return jsonError("Non è stato possibile registrare il documento. Il file temporaneo è stato eliminato.", 503);
  }

  const { error: auditError } = await admin.from("audit_events").insert({
    organization_id: context.principal.organizationId,
    actor_subject: userData.user.id,
    action: "document_antivirus_passed",
    resource_type: "document",
    resource_id: documentId,
    metadata: {
      engine: scan.engine,
      engine_version: scan.engineVersion,
      signature_updated_at: scan.signatureUpdatedAt,
      sha256: scan.sha256,
      media_type: mediaType,
      byte_size: bytes.byteLength,
    },
  });
  if (auditError) {
    await admin.from("documents").update({ scan_status: "error" }).eq("organization_id", context.principal.organizationId).eq("id", documentId);
    await admin.storage.from(BUCKET).remove([objectKey]);
    return jsonError("Il registro di sicurezza non è disponibile. Il documento è stato bloccato e non può essere elaborato.", 503);
  }

  const { data: cleanDocument, error: cleanError } = await admin.from("documents")
    .update({ scan_status: "clean" })
    .eq("organization_id", context.principal.organizationId)
    .eq("id", documentId)
    .eq("scan_status", "pending")
    .select("id")
    .single();
  if (cleanError || !cleanDocument) {
    await admin.from("documents").update({ scan_status: "error" }).eq("organization_id", context.principal.organizationId).eq("id", documentId);
    await admin.storage.from(BUCKET).remove([objectKey]);
    return jsonError("Non è stato possibile completare la registrazione del controllo antivirus. Documento bloccato.", 503);
  }

  return NextResponse.json({
    documentId,
    status: "verificato_antivirus",
    scan: { engine: scan.engine, engineVersion: scan.engineVersion, signatureUpdatedAt: scan.signatureUpdatedAt },
    message: "Controllo antivirus superato. Il documento è archiviato in area privata; l'estrazione e l'analisi AI richiedono ancora ulteriori controlli.",
  }, { status: 201, headers: noStore });
}


/**
 * Permanently removes one document and every approved patient-message object.
 * The sequence is deliberately fail-closed: block OCR/new shares, revoke every
 * QR/session, remove private objects, then delete metadata (which cascades to
 * versions and shares). If storage deletion fails, metadata remains blocked so
 * the operation can be safely retried.
 */
export async function DELETE(request: NextRequest) {
  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  const documentId = request.nextUrl.searchParams.get("documentId") ?? "";
  const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (!uuid.test(organizationId) || !uuid.test(documentId)) {
    return jsonError("Seleziona un documento valido.", 400);
  }

  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8_192) return jsonError("Accesso richiesto.", 401);

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return jsonError("Account Sanità360 non configurato.", 503);

  try {
    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user) return jsonError("Sessione non valida.", 401);

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      db: { schema: "medora" },
    });
    const { data: memberships, error: membershipError } = await admin.from("memberships")
      .select("organization_id,user_subject,role,status")
      .eq("user_subject", userData.user.id);
    if (membershipError || !memberships) return jsonError("Impossibile verificare le autorizzazioni dello studio.", 503);

    const membershipRecords: MembershipRecord[] = memberships.map((item) => ({
      organizationId: item.organization_id,
      role: item.role,
      status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
    }));
    const context = await resolveMedoraRequestContext(
      { subject: userData.user.id },
      organizationId,
      "documents:delete",
      { listForSubject: async () => membershipRecords },
    );
    if (!context.ok) return jsonError("Non hai i permessi per eliminare documenti da questo studio.", 403);

    const { data: document, error: documentError } = await admin.from("documents")
      .select("id,object_key,scan_status")
      .eq("organization_id", context.principal.organizationId)
      .eq("id", documentId)
      .maybeSingle();
    if (documentError) return jsonError("Impossibile verificare il documento.", 503);
    if (!document) return jsonError("Documento non trovato.", 404);

    const prefix = `${context.principal.organizationId}/${document.id}/`;
    if (typeof document.object_key !== "string" || !document.object_key.startsWith(prefix)) {
      return jsonError("Percorso archivio non valido: eliminazione bloccata per sicurezza.", 409);
    }

    const { data: versions, error: versionsError } = await admin.from("patient_message_versions")
      .select("id,content_object_key")
      .eq("organization_id", context.principal.organizationId)
      .eq("document_id", document.id);
    if (versionsError || !versions) return jsonError("Impossibile verificare le versioni condivise.", 503);

    const objectKeys = [...new Set([
      document.object_key,
      ...versions.map((version) => version.content_object_key),
    ])];
    if (objectKeys.length > 501 || objectKeys.some((key) =>
      typeof key !== "string" || !key.startsWith(prefix) || key.includes("..") || key.startsWith("/"))) {
      return jsonError("Percorsi degli oggetti non verificabili: eliminazione bloccata.", 409);
    }

    const { data: shares, error: sharesError } = await admin.from("qr_shares")
      .select("id,consumed_at,revoked_at,patient_session_revoked_at")
      .eq("organization_id", context.principal.organizationId)
      .eq("document_id", document.id);
    if (sharesError || !shares) return jsonError("Impossibile verificare le condivisioni QR.", 503);

    const { error: auditStartError } = await admin.from("audit_events").insert({
      organization_id: context.principal.organizationId,
      actor_subject: userData.user.id,
      action: "document_deletion_started",
      resource_type: "document",
      resource_id: document.id,
      metadata: { storage_object_count: objectKeys.length, approved_version_count: versions.length, qr_share_count: shares.length },
    });
    if (auditStartError) return jsonError("Registro di sicurezza non disponibile. Nessun file è stato eliminato.", 503);

    // Block future extraction and QR listing before revoking existing shares.
    const { error: blockError } = await admin.from("documents")
      .update({ scan_status: "error" })
      .eq("organization_id", context.principal.organizationId)
      .eq("id", document.id);
    if (blockError) return jsonError("Non è stato possibile bloccare il documento. Nessun file è stato eliminato.", 503);

    const consumedIds = shares.filter((share) => share.consumed_at && !share.patient_session_revoked_at).map((share) => share.id);
    const unconsumedIds = shares.filter((share) => !share.consumed_at && !share.revoked_at).map((share) => share.id);
    if (consumedIds.length) {
      const { error } = await admin.from("qr_shares")
        .update({ patient_session_revoked_at: new Date().toISOString() })
        .in("id", consumedIds)
        .is("patient_session_revoked_at", null);
      if (error) return jsonError("Revoca delle sessioni paziente non riuscita. Riprova: i file sono ancora conservati.", 503);
    }
    if (unconsumedIds.length) {
      const { error } = await admin.from("qr_shares")
        .update({ revoked_at: new Date().toISOString() })
        .in("id", unconsumedIds)
        .is("revoked_at", null);
      if (error) return jsonError("Revoca dei codici QR non riuscita. Riprova: i file sono ancora conservati.", 503);
    }

    const { data: remainingShares, error: verifySharesError } = await admin.from("qr_shares")
      .select("id,consumed_at,revoked_at,patient_session_revoked_at")
      .eq("organization_id", context.principal.organizationId)
      .eq("document_id", document.id);
    if (verifySharesError || !remainingShares || remainingShares.some((share) =>
      share.consumed_at ? !share.patient_session_revoked_at : !share.revoked_at)) {
      return jsonError("Non è stato possibile verificare tutte le revoche QR. I file sono ancora conservati.", 503);
    }

    // Storage is not part of the PostgreSQL transaction. Keep metadata if any
    // object removal fails; the document remains blocked and deletion is retryable.
    for (let offset = 0; offset < objectKeys.length; offset += 100) {
      const batch = objectKeys.slice(offset, offset + 100);
      const { error } = await admin.storage.from(BUCKET).remove(batch);
      if (error) return jsonError("Eliminazione archivio incompleta. Il documento resta bloccato: ripeti l'eliminazione o contatta l'amministratore.", 503);
    }

    const { data: deleted, error: deleteError } = await admin.from("documents")
      .delete()
      .eq("organization_id", context.principal.organizationId)
      .eq("id", document.id)
      .select("id")
      .maybeSingle();
    if (deleteError || !deleted) {
      return jsonError("I file sono stati rimossi e le condivisioni revocate, ma la registrazione non è stata eliminata. Contatta l'amministratore.", 503);
    }

    const { error: auditCompleteError } = await admin.from("audit_events").insert({
      organization_id: context.principal.organizationId,
      actor_subject: userData.user.id,
      action: "document_deleted",
      resource_type: "document",
      resource_id: document.id,
      metadata: { storage_object_count: objectKeys.length, approved_version_count: versions.length, qr_share_count: shares.length },
    });
    return NextResponse.json({
      ok: true,
      deleted: true,
      auditRecorded: !auditCompleteError,
      message: auditCompleteError
        ? "Documento eliminato e condivisioni revocate. Il registro finale non è disponibile: avvisa l'amministratore."
        : "Documento eliminato. Versioni approvate e condivisioni QR revocate.",
    }, { headers: noStore });
  } catch {
    return jsonError("Servizio temporaneamente non disponibile. Verifica lo stato prima di riprovare.", 503);
  }
}
