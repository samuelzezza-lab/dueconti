import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { checkMedoraOcrHealth, extractMedoraDocument, isMedoraOcrConfigured } from "@/server/medora/document-ocr";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BUCKET = "sanita360-private-documents";
const MAX_BODY_BYTES = 4 * 1024;
const noStore = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

async function readBoundedJson(request: NextRequest): Promise<Record<string, unknown> | null> {
  const contentType = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json" || !request.body) return null;
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_BODY_BYTES) return null;
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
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
  try {
    const value: unknown = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  if (!token || !url || !anonKey || process.env.MEDORA_DOCUMENT_OCR_ENABLED !== "true" ||
      !isMedoraOcrConfigured(process.env)) {
    return NextResponse.json({ available: false }, { headers: noStore });
  }
  try {
    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await userClient.auth.getUser(token);
    const available = !error && !!data.user && await checkMedoraOcrHealth(process.env);
    return NextResponse.json({ available }, { headers: noStore });
  } catch {
    return NextResponse.json({ available: false }, { headers: noStore });
  }
}

export async function POST(request: NextRequest) {
  if (process.env.MEDORA_DOCUMENT_OCR_ENABLED !== "true") {
    return jsonError("ocr_not_enabled", 503);
  }
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8_192) return jsonError("Accesso richiesto.", 401);

  const input = await readBoundedJson(request);
  if (!input || typeof input.organizationId !== "string" ||
      typeof input.documentId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.organizationId) ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.documentId)) {
    return jsonError("Richiesta non valida.", 400);
  }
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
    const { data: memberships, error: membershipError } = await admin
      .from("memberships")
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
      input.organizationId,
      "documents:read",
      { listForSubject: async () => membershipRecords },
    );
    if (!context.ok) return jsonError("Non hai i permessi per leggere i documenti di questo studio.", 403);
    if (!await checkMedoraOcrHealth(process.env)) {
      return jsonError("Servizio OCR privato non disponibile o non pronto.", 503);
    }

    const { data: document, error: documentError } = await admin
      .from("documents")
      .select("id,object_key,detected_media_type,byte_size,content_sha256,scan_status")
      .eq("organization_id", context.principal.organizationId)
      .eq("id", input.documentId)
      .maybeSingle();
    if (documentError) return jsonError("Impossibile leggere il documento.", 503);
    if (!document || document.scan_status !== "clean") return jsonError("Il documento non è disponibile: deve prima superare il controllo antivirus.", 404);
    if (typeof document.object_key !== "string" ||
        !document.object_key.startsWith(`${context.principal.organizationId}/${document.id}/`) ||
        !Number.isInteger(document.byte_size) || document.byte_size < 1 || document.byte_size > 15 * 1024 * 1024 ||
        typeof document.detected_media_type !== "string" ||
        typeof document.content_sha256 !== "string" || !/^[a-f0-9]{64}$/.test(document.content_sha256)) {
      return jsonError("Metadati del documento non validi.", 409);
    }

    const { data: file, error: downloadError } = await admin.storage.from(BUCKET).download(document.object_key);
    if (downloadError || !file) return jsonError("Il documento non è disponibile nell'archivio privato.", 503);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.byteLength !== document.byte_size ||
        createHash("sha256").update(bytes).digest("hex") !== document.content_sha256) {
      return jsonError("Il controllo di integrità del documento non è riuscito.", 409);
    }

    const extraction = await extractMedoraDocument(
      bytes,
      document.detected_media_type,
      document.content_sha256,
      process.env,
    );
    if (!extraction.ok) {
      if (extraction.reason === "too_large" || extraction.reason === "too_many_pages") {
        return jsonError("Documento troppo lungo: il limite attuale è di 5 pagine PDF e 28.000 caratteri.", 413);
      }
      if (extraction.reason === "unsupported") return jsonError("Formato non ancora supportato per l'estrazione del testo.", 415);
      return jsonError("Estrazione non disponibile. Il documento originale resta invariato.", 503);
    }

    const { error: auditError } = await admin.from("audit_events").insert({
      organization_id: context.principal.organizationId,
      actor_subject: userData.user.id,
      action: "document_text_extracted",
      resource_type: "document",
      resource_id: document.id,
      metadata: {
        engine: extraction.engine,
        engine_version: extraction.engineVersion,
        languages: extraction.languages,
        sha256: extraction.sha256,
        pages: extraction.pages.length,
        characters: extraction.totalChars,
      },
    });
    if (auditError) return jsonError("Registro attività non disponibile. Il testo estratto non è stato restituito.", 503);

    const text = extraction.pages
      .map((page) => `[Pagina ${page.page}]\n${page.text}`)
      .join("\n\n");
    return NextResponse.json({
      documentId: document.id,
      pages: extraction.pages,
      text,
      engine: extraction.engine,
      engineVersion: extraction.engineVersion,
      totalChars: extraction.totalChars,
      humanReviewRequired: true,
    }, { headers: noStore });
  } catch {
    // Never log source documents, extracted text, patient data or credentials.
    return jsonError("Servizio temporaneamente non disponibile.", 503);
  }
}
