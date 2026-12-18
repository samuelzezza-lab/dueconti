import { createHash, randomUUID } from "node:crypto";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { detectMedoraUploadType } from "@/server/medora/file-validation";
import { isMedoraScannerConfigured, scanMedoraDocument } from "@/server/medora/document-scanner";
import { extractMedoraDocument, isMedoraOcrConfigured } from "@/server/medora/document-ocr";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";
import { readBoundedBody } from "@/server/medora/bounded-body";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { getWorkPilotOrganizationSector, isWorkPilotSectorId } from "@/server/medora/sector-boundary";
import { isMedoraDocumentProcessingApproved } from "@/server/medora/document-release";
import { cleanupMedoraUploadArtifacts } from "@/server/medora/document-upload-lifecycle";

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


export async function GET(request: NextRequest) {
  const available = process.env.MEDORA_DOCUMENT_UPLOAD_ENABLED === "true" &&
    isMedoraDocumentProcessingApproved(process.env) &&
    Boolean(
      process.env.MEDORA_SUPABASE_URL &&
      process.env.MEDORA_SUPABASE_ANON_KEY &&
      process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY
    ) &&
    isMedoraScannerConfigured(process.env) && isMedoraOcrConfigured(process.env);
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const organizationId = request.nextUrl.searchParams.get("organizationId") ?? "";
  if (!token || !organizationId) {
    return NextResponse.json({ available, documents: [] }, { headers: noStore });
  }
  if (token.length > 8_192 || organizationId.length > 128) return jsonError("Richiesta non valida.", 400);

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) return jsonError("Account Sanità360 non ancora configurato.", 503);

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
      .select("organization_id,user_subject,role,status").eq("user_subject", userData.user.id);
    if (membershipError || !memberships) return jsonError("Impossibile verificare lo studio.", 503);
    const records: MembershipRecord[] = memberships.map((item) => ({
      organizationId: item.organization_id,
      role: item.role,
      status: item.status === "active" ? "active" : item.status === "suspended" ? "suspended" : "invited",
    }));
    const context = await resolveMedoraRequestContext(
      { subject: userData.user.id },
      organizationId,
      "documents:read",
      { listForSubject: async () => records },
    );
    if (!context.ok) return jsonError("Studio non accessibile.", 403);
    const organizationSector = await getWorkPilotOrganizationSector(admin, context.principal.organizationId);
    if (!organizationSector.ok || organizationSector.sectorId !== "health") return jsonError("Documenti disponibili solo negli spazi sanitari Sanità360.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return jsonError("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);

    const { data: documents, error: documentsError } = await admin.from("documents")
      .select("id,department_id,detected_media_type,byte_size,extraction_status,extracted_page_count,extraction_method,created_at")
      .eq("organization_id", context.principal.organizationId)
      .eq("scan_status", "clean")
      .eq("extraction_status", "completed")
      .order("created_at", { ascending: false })
      .limit(50);
    if (documentsError || !documents) return jsonError("Impossibile leggere l'elenco dei documenti.", 503);

    const accessibleDocuments = [];
    for (const document of documents) {
      const access = await requireMedoraResourceDepartmentAccess(
        admin, context.principal.organizationId, document.department_id ?? null, userData.user.id,
      );
      if (access.allowed) accessibleDocuments.push(document);
    }

    return NextResponse.json({
      available,
      documents: accessibleDocuments.map((document) => ({
        id: document.id,
        mediaType: document.detected_media_type,
        byteSize: document.byte_size,
        pageCount: document.extracted_page_count,
        extractionMethod: document.extraction_method,
        createdAt: document.created_at,
      })),
    }, { headers: noStore });
  } catch {
    return jsonError("Servizio documenti temporaneamente non disponibile.", 503);
  }
}

export async function POST(request: NextRequest) {
  // Storage is deliberately opt-in and remains disabled until the dedicated
  // project, private bucket, malware scanning and compliance gates are ready.
  if (process.env.MEDORA_DOCUMENT_UPLOAD_ENABLED !== "true" || !isMedoraDocumentProcessingApproved(process.env)) {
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

  const uploadRateLimit = await consumeMedoraRateLimit(
    admin, serviceKey, "professional_document_upload", userData.user.id, 3600, 10,
  );
  if (uploadRateLimit === "unavailable") return jsonError("Protezione caricamenti temporaneamente non disponibile. Riprova.", 503);
  if (uploadRateLimit === "limited") {
    return NextResponse.json(
      { error: "Hai raggiunto il limite di 10 caricamenti documenti per ora. Riprova più tardi." },
      { status: 429, headers: { ...noStore, "Retry-After": "3600" } },
    );
  }

  const boundedBody = await readBoundedBody(request, MAX_REQUEST_BYTES);
  if (!boundedBody.ok) {
    return boundedBody.reason === "too_large"
      ? jsonError("Il caricamento supera il limite consentito.", 413)
      : jsonError("Caricamento interrotto o non valido.", 400);
  }

  let form: FormData;
  try {
    const boundedBuffer = boundedBody.bytes.buffer.slice(
      boundedBody.bytes.byteOffset,
      boundedBody.bytes.byteOffset + boundedBody.bytes.byteLength,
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
  const sectorId = form.get("sectorId");
  const file = form.get("file");
  const departmentIdValue = form.get("departmentId");
  const departmentId = typeof departmentIdValue === "string" && departmentIdValue.trim() ? departmentIdValue.trim() : null;
  if (typeof organizationId !== "string" || !organizationId.trim() || !isWorkPilotSectorId(sectorId) ||
      (departmentId !== null && !isCanonicalUuid(departmentId)) || !(file instanceof File)) {
    return jsonError("Seleziona lo studio e un file da caricare.", 400);
  }
  if (file.size < 1 || file.size > MAX_FILE_BYTES) {
    return jsonError("Il file deve avere una dimensione massima di 15 MB.", 413);
  }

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
  const organizationSector = await getWorkPilotOrganizationSector(admin, context.principal.organizationId);
  if (!organizationSector.ok || organizationSector.sectorId !== "health" || sectorId !== "health") return jsonError("Caricamento documenti disponibile solo negli spazi sanitari Sanità360.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return jsonError("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);
  const departmentAccess = await requireMedoraResourceDepartmentAccess(
    admin, context.principal.organizationId, departmentId, userData.user.id,
  );
  if (!departmentAccess.allowed) return jsonError("Reparto non autorizzato o controllo di accesso non disponibile. Seleziona un reparto a cui sei assegnato.", 403);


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

  const cleanupUpload = (quarantineKeys: readonly string[] = [], privateKeys: readonly string[] = []) =>
    cleanupMedoraUploadArtifacts({
      quarantineKeys,
      privateKeys,
      remove: async (bucket, keys) => {
        const { error } = await admin.storage.from(bucket).remove([...keys]);
        return !error;
      },
    });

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
    const cleanupOk = await cleanupUpload([quarantineKey]);
    if (!cleanupOk) return jsonError("Controllo antivirus non superato e pulizia della quarantena incompleta. Il file resta non disponibile; contatta l'amministratore.", 503);
    if (scan.reason === "infected") return jsonError("Il file non ha superato il controllo antivirus e non è stato archiviato.", 422);
    return jsonError("Controllo antivirus non disponibile o non aggiornato. Il file non è stato accettato: riprova più tardi.", 503);
  }

  const extraction = await extractMedoraDocument(bytes, mediaType, checksum, process.env);
  if (!extraction.ok) {
    const cleanupOk = await cleanupUpload([quarantineKey]);
    if (!cleanupOk) return jsonError("Estrazione non completata e pulizia della quarantena incompleta. Il file resta non disponibile; contatta l'amministratore.", 503);
    const reason = extraction.reason === "no_text" ? "Nel file non è stato trovato testo leggibile." : "Estrazione del testo non disponibile o non riuscita. Il file non è stato archiviato: riprova più tardi.";
    return jsonError(reason, 503);
  }

  const extractedTextKey = context.principal.organizationId + "/" + documentId + "/" + randomUUID() + ".txt";
  const extractedTextBytes = new TextEncoder().encode(extraction.text);
  const { error: extractedTextError } = await admin.storage.from(BUCKET).upload(extractedTextKey, extractedTextBytes, {
    contentType: "text/plain; charset=utf-8", cacheControl: "0", upsert: false,
  });
  if (extractedTextError) {
    const cleanupOk = await cleanupUpload([quarantineKey]);
    if (!cleanupOk) return jsonError("Salvataggio non completato e pulizia della quarantena incompleta. Il file resta non disponibile; contatta l'amministratore.", 503);
    return jsonError("Non è stato possibile salvare in area privata il testo estratto. Il file non è stato attivato.", 503);
  }

  const { error: storageError } = await admin.storage
    .from(BUCKET)
    .upload(objectKey, fileBody, {
      contentType: mediaType,
      cacheControl: "0",
      upsert: false,
    });
  if (storageError) {
    const cleanupOk = await cleanupUpload([quarantineKey], [extractedTextKey]);
    if (!cleanupOk) return jsonError("Archiviazione non completata e pulizia dei file temporanei incompleta. Il documento resta non disponibile; contatta l'amministratore.", 503);
    return jsonError("Archiviazione privata non disponibile. Riprova più tardi.", 503);
  }

  const { error: quarantineRemovalError } = await admin.storage
    .from(QUARANTINE_BUCKET)
    .remove([quarantineKey]);
  if (quarantineRemovalError) {
    const cleanupOk = await cleanupUpload([quarantineKey], [objectKey, extractedTextKey]);
    return cleanupOk
      ? jsonError("Non è stato possibile svuotare la quarantena. Il documento non è stato attivato e i file sono stati rimossi.", 503)
      : jsonError("Svuotamento quarantena incompleto. Il documento resta non disponibile; pulizia da verificare dall'amministratore.", 503);
  }

  const { error: metadataError } = await admin
    .from("documents")
    .insert({
      id: documentId,
      organization_id: context.principal.organizationId,
      department_id: departmentId,
      uploaded_by: userData.user.id,
      object_key: objectKey,
      detected_media_type: mediaType,
      byte_size: bytes.byteLength,
      content_sha256: checksum,
      scan_status: "pending",
      extraction_status: "completed",
      extracted_text_key: extractedTextKey,
      extracted_page_count: extraction.pageCount,
      extraction_method: extraction.method,
    });

  if (metadataError) {
    const cleanupOk = await cleanupUpload([], [objectKey, extractedTextKey]);
    return cleanupOk
      ? jsonError("Non è stato possibile registrare il documento. I file temporanei sono stati eliminati.", 503)
      : jsonError("Registrazione non riuscita e pulizia dei file incompleta. Il documento resta non disponibile; contatta l'amministratore.", 503);
  }

  const { error: auditError } = await admin.from("audit_events").insert({
    organization_id: context.principal.organizationId,
    department_id: departmentId,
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
    const { error: blockError } = await admin.from("documents").update({ scan_status: "error" })
      .eq("organization_id", context.principal.organizationId).eq("id", documentId);
    const cleanupOk = await cleanupUpload([], [objectKey, extractedTextKey]);
    if (blockError || !cleanupOk) return jsonError("Registro di sicurezza non disponibile. Il documento non è utilizzabile; pulizia o blocco da verificare dall'amministratore.", 503);
    return jsonError("Il registro di sicurezza non è disponibile. Il documento è stato bloccato e i file rimossi.", 503);
  }

  const { data: cleanDocument, error: cleanError } = await admin.from("documents")
    .update({ scan_status: "clean" })
    .eq("organization_id", context.principal.organizationId)
    .eq("id", documentId)
    .eq("scan_status", "pending")
    .select("id")
    .single();
  if (cleanError || !cleanDocument) {
    const { error: blockError } = await admin.from("documents").update({ scan_status: "error" })
      .eq("organization_id", context.principal.organizationId).eq("id", documentId);
    const cleanupOk = await cleanupUpload([], [objectKey, extractedTextKey]);
    if (blockError || !cleanupOk) return jsonError("Finalizzazione fallita. Il documento non è utilizzabile; pulizia o blocco da verificare dall'amministratore.", 503);
    return jsonError("Non è stato possibile completare la registrazione del controllo antivirus. Documento bloccato e file rimossi.", 503);
  }

  return NextResponse.json({
    documentId,
    status: "verificato_antivirus_e_testo_estratto",
    scan: { engine: scan.engine, engineVersion: scan.engineVersion, signatureUpdatedAt: scan.signatureUpdatedAt },
    extraction: { pageCount: extraction.pageCount, method: extraction.method },
    message: "Controllo antivirus superato e testo estratto in area privata. Seleziona il documento nell'attività AI; ogni risultato richiede revisione del professionista.",
  }, { status: 201, headers: noStore });
}
