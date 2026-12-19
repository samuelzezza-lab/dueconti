import { NextRequest, NextResponse } from "next/server";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { decodeStrictUtf8 } from "@/server/medora/strict-utf8";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { getWorkPilotOrganizationSector } from "@/server/medora/sector-boundary";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_EXTRACTED_TEXT_BYTES = 512 * 1024;
const BUCKET = "sanita360-private-documents";
const noStore = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ documentId: string }> },
) {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8_192) return jsonError("Accesso richiesto.", 401);

  const { documentId } = await params;
  if (!isCanonicalUuid(documentId)) {
    return jsonError("Documento non valido.", 400);
  }

  const organizationId = request.nextUrl.searchParams.get("organizationId");
  if (!isCanonicalUuid(organizationId)) {
    return jsonError("Seleziona lo studio.", 400);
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
    if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return jsonError("Sessione revocata o non più attiva.", 401);
    const { data: memberships, error: membershipError } = await admin
      .from("memberships")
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
      organizationId,
      "documents:read",
      { listForSubject: async () => records },
    );
    if (!context.ok) return jsonError("Non hai i permessi per leggere i documenti di questo studio.", 403);
    const organizationSector = await getWorkPilotOrganizationSector(admin, context.principal.organizationId);
    if (!organizationSector.ok || organizationSector.sectorId !== "health") {
      return jsonError("Lettura dei documenti disponibile solo negli spazi sanitari Sanità360.", 403);
    }
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return jsonError("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);

    const readRateLimit = await consumeMedoraRateLimit(
      admin, serviceKey, "professional_document_read", userData.user.id, 3600, 120,
    );
    if (readRateLimit === "unavailable") return jsonError("Protezione lettura documenti temporaneamente non disponibile. Riprova.", 503);
    if (readRateLimit === "limited") {
      return NextResponse.json(
        { error: "Hai raggiunto il limite orario di lettura dei documenti. Riprova più tardi." },
        { status: 429, headers: { ...noStore, "Retry-After": "3600" } },
      );
    }

    const { data: document, error: documentError } = await admin
      .from("documents")
      .select("id,organization_id,department_id,scan_status,extraction_status,extracted_text_key,extracted_page_count,extraction_method")
      .eq("id", documentId)
      .eq("organization_id", context.principal.organizationId)
      .maybeSingle();
    if (documentError) return jsonError("Impossibile verificare il documento.", 503);
    if (!document) return jsonError("Documento non trovato.", 404);
    const departmentAccess = await requireMedoraResourceDepartmentAccess(
      admin, context.principal.organizationId, document.department_id ?? null, userData.user.id,
    );
    if (!departmentAccess.allowed) return jsonError("Documento non accessibile: reparto non autorizzato o controllo non disponibile.", 403);
    if (document.scan_status !== "clean" || document.extraction_status !== "completed" ||
        typeof document.extracted_text_key !== "string") {
      return jsonError("Il documento non è disponibile per l'elaborazione.", 409);
    }

    const expectedPrefix = `${context.principal.organizationId}/${documentId}/`;
    if (!document.extracted_text_key.startsWith(expectedPrefix) ||
        !document.extracted_text_key.endsWith(".txt")) {
      return jsonError("Riferimento al testo non valido.", 409);
    }

    const { data: file, error: downloadError } = await admin.storage
      .from(BUCKET)
      .download(document.extracted_text_key);
    if (downloadError || !file) return jsonError("Testo estratto non disponibile.", 503);
    if (file.size < 1 || file.size > MAX_EXTRACTED_TEXT_BYTES) {
      return jsonError("Il testo estratto supera il limite consentito.", 413);
    }

    const extractedBytes = await file.arrayBuffer();
    if (extractedBytes.byteLength < 1 || extractedBytes.byteLength > MAX_EXTRACTED_TEXT_BYTES) {
      return jsonError("Il testo estratto supera il limite consentito.", 413);
    }
    const extractedText = decodeStrictUtf8(extractedBytes);
    if (extractedText === null || !extractedText.trim()) {
      return jsonError("Il testo estratto non è valido.", 422);
    }

    const { error: auditError } = await admin.from("audit_events").insert({
      organization_id: context.principal.organizationId,
      department_id: document.department_id ?? null,
      actor_subject: userData.user.id,
      action: "document_text_read",
      resource_type: "document",
      resource_id: document.id,
      metadata: {
        extraction_method: document.extraction_method,
        page_count: document.extracted_page_count,
        text_bytes: new TextEncoder().encode(extractedText).byteLength,
      },
    });
    if (auditError) return jsonError("Registro di sicurezza non disponibile. Il testo non è stato consegnato.", 503);

    return NextResponse.json({
      documentId: document.id,
      text: extractedText,
      pageCount: document.extracted_page_count,
      extractionMethod: document.extraction_method,
      humanReviewRequired: true,
    }, { headers: noStore });
  } catch {
    return jsonError("Servizio temporaneamente non disponibile.", 503);
  }
}
