import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { requireMedoraMfaForOrganization } from "@/server/medora/mfa-assurance";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { decideMedoraAiTask, isHealthcareMedoraAiTask, isMedoraAiSectorApproved } from "@/server/medora/ai-policy";
import { runMedoraAiTask } from "@/server/medora/ai-gateway";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";
import { estimateMedoraAiCostUsdMicros, estimateMedoraAiReservationCostUsdMicros, getMedoraAiPricing } from "@/server/medora/ai-usage";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { decodeStrictUtf8 } from "@/server/medora/strict-utf8";
import { requireMedoraResourceDepartmentAccess } from "@/server/medora/department-boundary";
import { getWorkPilotOrganizationSector, isWorkPilotSectorId } from "@/server/medora/sector-boundary";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64 * 1024;
const MAX_EXTRACTED_TEXT_BYTES = 512 * 1024;
const DOCUMENT_BUCKET = "sanita360-private-documents";
const noStore = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: noStore });
}


export async function POST(request: NextRequest) {
  // A reserved slot is released on unexpected exceptions; expiry is only a fallback.
  let releaseBudgetReservation: (() => Promise<void>) | null = null;
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token || token.length > 8_192) return jsonError("Accesso richiesto.", 401);

  const body = await readBoundedJson(request, MAX_BODY_BYTES);
  if (!body.ok) return jsonError(body.tooLarge ? "Richiesta troppo grande." : "Richiesta non valida.", body.tooLarge ? 413 : 400);
  const input = body.value;
  if (typeof input.task !== "string" || !isCanonicalUuid(input.organizationId)) {
    return jsonError("Attività o studio non validi.", 400);
  }

  const url = process.env.MEDORA_SUPABASE_URL;
  const anonKey = process.env.MEDORA_SUPABASE_ANON_KEY;
  const serviceKey = process.env.MEDORA_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) {
    return jsonError("Account Sanità360 non ancora configurato.", 503);
  }

  try {
    const userClient = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: userData, error: userError } = await userClient.auth.getUser(token);
    if (userError || !userData.user) return jsonError("Sessione non valida.", 401);

    // The service-role client is used only server-side to read the membership.
    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      db: { schema: "medora" },
    });
    if (!(await isActiveMedoraAuthSession(admin, userData.user.id, token))) return jsonError("Sessione revocata o non più attiva.", 401);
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
    const policy = decideMedoraAiTask(input.task);
    if (!policy.allowed) return jsonError("Attività non consentita.", 400);

    const context = await resolveMedoraRequestContext(
      { subject: userData.user.id },
      input.organizationId,
      policy.permission,
      { listForSubject: async () => membershipRecords },
    );
    if (!context.ok) return jsonError("Non hai i permessi per questo studio.", 403);
    if (!isWorkPilotSectorId(input.sectorId)) return jsonError("Seleziona un settore professionale valido.", 400);
    const organizationSector = await getWorkPilotOrganizationSector(admin, context.principal.organizationId);
    if (!organizationSector.ok) return jsonError("Lo spazio di lavoro non ha un settore assegnato. Contatta il proprietario.", 403);
    if (organizationSector.sectorId !== input.sectorId) return jsonError("Il settore selezionato non corrisponde allo spazio di lavoro. Seleziona lo studio corretto.", 403);
    if (isHealthcareMedoraAiTask(input.task) && organizationSector.sectorId !== "health") return jsonError("Questa funzione è disponibile soltanto nello spazio sanitario.", 403);
    if (!(await requireMedoraMfaForOrganization(admin, context.principal.organizationId, userData.user.id, token))) return jsonError("È richiesta una sessione con autenticazione a più fattori per questo studio.", 403);

    // Enforce the legal release gate before rate limits, reservations or provider work.
    if (process.env.MEDORA_AI_PROCESSING_APPROVED !== "true") {
      return jsonError("Elaborazione AI sospesa in attesa dell’approvazione privacy e contrattuale.", 503);
    }
    if (!isMedoraAiSectorApproved(
      organizationSector.sectorId,
      process.env.MEDORA_AI_APPROVED_SECTORS,
    )) {
      return jsonError("Elaborazione AI non approvata per questo settore professionale.", 503);
    }

    const aiRateLimit = await consumeMedoraRateLimit(
      admin, serviceKey, "professional_ai_task",
      (input.task === "assistant_chat" || input.task === "professional_assistant_chat") ? userData.user.id + ":chat" : userData.user.id,
      3600, (input.task === "assistant_chat" || input.task === "professional_assistant_chat") ? 60 : 10,
    );
    if (aiRateLimit === "unavailable") {
      return jsonError("Protezione delle richieste AI temporaneamente non disponibile. Riprova.", 503);
    }
    if (aiRateLimit === "limited") {
      return NextResponse.json(
        { error: (input.task === "assistant_chat" || input.task === "professional_assistant_chat") ? "Hai raggiunto il limite di 60 messaggi all'ora. Riprova più tardi." : "Hai raggiunto il limite di 10 elaborazioni AI per ora. Riprova più tardi." },
        { status: 429, headers: { ...noStore, "Retry-After": "3600" } },
      );
    }

    // Never trust the client to choose the AI policy context. The sector below
    // comes from the immutable organization record checked above.
    let aiBody: Record<string, unknown> = {
      task: input.task,
      organizationId: input.organizationId,
      content: typeof input.content === "string" ? input.content : "",
      sectorId: organizationSector.sectorId,
      ...(typeof input.targetLanguage === "string" ? { targetLanguage: input.targetLanguage } : {}),
    };
    let auditDepartmentId: string | null = null;
    if (input.documentId === undefined) {
      const requestedDepartmentId = input.departmentId === undefined ? null : input.departmentId;
      if (requestedDepartmentId !== null && (typeof requestedDepartmentId !== "string" || !isCanonicalUuid(requestedDepartmentId))) {
        return jsonError("Reparto non valido.", 400);
      }
      const departmentAccess = await requireMedoraResourceDepartmentAccess(
        admin, context.principal.organizationId, requestedDepartmentId as string | null, userData.user.id,
      );
      if (!departmentAccess.allowed) return jsonError("Seleziona un reparto a cui sei assegnato prima di elaborare contenuti.", 403);
      auditDepartmentId = requestedDepartmentId as string | null;
    }
    if (input.documentId !== undefined) {
      if (typeof input.documentId !== "string" ||
          !isCanonicalUuid(input.documentId)) {
        return jsonError("Documento non valido.", 400);
      }
      const { data: document, error: documentError } = await admin
        .from("documents")
        .select("id,organization_id,department_id,scan_status,extraction_status,extracted_text_key,extracted_page_count,extraction_method")
        .eq("id", input.documentId)
        .eq("organization_id", context.principal.organizationId)
        .maybeSingle();
      if (documentError) return jsonError("Impossibile verificare il documento.", 503);
      if (!document || document.scan_status !== "clean" || document.extraction_status !== "completed" ||
          typeof document.extracted_text_key !== "string") {
        return jsonError("Documento non disponibile per l'elaborazione.", 404);
      }
      const departmentAccess = await requireMedoraResourceDepartmentAccess(
        admin, context.principal.organizationId, document.department_id ?? null, userData.user.id,
      );
      if (!departmentAccess.allowed) return jsonError("Documento non accessibile: reparto non autorizzato o controllo non disponibile.", 403);
      auditDepartmentId = document.department_id ?? null;
      const expectedPrefix = `${context.principal.organizationId}/${document.id}/`;
      if (!document.extracted_text_key.startsWith(expectedPrefix) || !document.extracted_text_key.endsWith(".txt")) {
        return jsonError("Riferimento al testo non valido.", 409);
      }
      const { data: extractedFile, error: extractedError } = await admin.storage
        .from(DOCUMENT_BUCKET)
        .download(document.extracted_text_key);
      if (extractedError || !extractedFile) return jsonError("Testo estratto non disponibile.", 503);
      if (extractedFile.size < 1 || extractedFile.size > MAX_EXTRACTED_TEXT_BYTES) {
        return jsonError("Il documento supera il limite di elaborazione.", 413);
      }
      const extractedBytes = await extractedFile.arrayBuffer();
      if (extractedBytes.byteLength < 1 || extractedBytes.byteLength > MAX_EXTRACTED_TEXT_BYTES) {
        return jsonError("Il documento supera il limite di elaborazione.", 413);
      }
      const extractedText = decodeStrictUtf8(extractedBytes);
      if (extractedText === null || !extractedText.trim() || extractedText.length > 120_000) {
        return jsonError("Il testo estratto non è valido o supera il limite AI.", 413);
      }
      const additionalContext = typeof input.content === "string" ? input.content.trim() : "";
      if (additionalContext.length > 30_000) return jsonError("Il testo aggiuntivo supera 30.000 caratteri.", 413);
      const combinedContent = [extractedText, additionalContext].filter(Boolean).join("\n\n");
      if (combinedContent.length > 120_000) return jsonError("Il contenuto supera il limite di elaborazione.", 413);

      const { error: auditError } = await admin.from("audit_events").insert({
        organization_id: context.principal.organizationId,
        department_id: document.department_id ?? null,
        actor_subject: userData.user.id,
        action: "document_ai_processing",
        resource_type: "document",
        resource_id: document.id,
        metadata: {
          task: input.task,
          extraction_method: document.extraction_method,
          page_count: document.extracted_page_count,
          text_characters: extractedText.length,
        },
      });
      if (auditError) return jsonError("Registro di sicurezza non disponibile. Il documento non è stato elaborato.", 503);
      aiBody = {
        task: input.task,
        organizationId: input.organizationId,
        content: combinedContent,
        sectorId: organizationSector.sectorId,
        ...(typeof input.targetLanguage === "string" ? { targetLanguage: input.targetLanguage } : {}),
      };
    }

    // A second, organization-wide daily ceiling prevents multiple team members
    // from multiplying the AI allowance. The identifier is HMACed before storage.
    const organizationAiLimit = await consumeMedoraRateLimit(
      admin, serviceKey, "professional_ai_task",
      context.principal.organizationId + ":daily-ai",
      86_400, 500,
    );
    if (organizationAiLimit === "unavailable") {
      return jsonError("Protezione giornaliera AI temporaneamente non disponibile. Riprova.", 503);
    }
    if (organizationAiLimit === "limited") {
      return NextResponse.json(
        { error: "Lo studio ha raggiunto il limite giornaliero di elaborazioni AI. Riprova domani." },
        { status: 429, headers: { ...noStore, "Retry-After": "86400" } },
      );
    }

    // Every provider, including self-hosted inference, must have an explicit
    // internal cost rate card before a request can consume the monthly budget.
    const configuredProvider = process.env.MEDORA_AI_PROVIDER;
    const aiPricing = getMedoraAiPricing(configuredProvider, process.env);
    if (!aiPricing) {
      return jsonError("Tariffa interna AI non configurata per il provider attivo. Richiedi la configurazione all'amministratore.", 503);
    }
    const budgetContent = typeof aiBody.content === "string" ? aiBody.content : "";
    const contentUtf8Bytes = new TextEncoder().encode(budgetContent).byteLength;
    const reservedCostUsdMicros = estimateMedoraAiReservationCostUsdMicros(configuredProvider, contentUtf8Bytes, process.env);
    if (reservedCostUsdMicros === null) {
      return jsonError("Contenuto troppo grande per il controllo del budget AI.", 413);
    }

    const reservationId = crypto.randomUUID();
    // Keep a typed closure instead of storing a generic Supabase client: the
    // service client is bound to the medora schema at construction.
    releaseBudgetReservation = async () => {
      await admin.rpc("release_organization_ai_budget", { p_reservation_id: reservationId });
    };
    const { data: budgetReserved, error: budgetReservationError } = await admin.rpc(
      "reserve_organization_ai_budget",
      {
        p_organization_id: context.principal.organizationId,
        p_reservation_id: reservationId,
        p_reserved_cost_usd_micros: reservedCostUsdMicros,
      },
    );
    if (budgetReservationError) {
      // The RPC may have committed even if the client lost its response.
      try { await releaseBudgetReservation?.(); } catch { /* Expiry remains the fallback. */ }
      return jsonError("Controllo del budget AI temporaneamente non disponibile. Riprova.", 503);
    }
    if (budgetReserved !== true) {
      return NextResponse.json(
        { error: "Lo studio ha esaurito il budget AI mensile oppure il piano non è attivo. Contatta l'amministratore dello studio." },
        { status: 429, headers: { ...noStore, "Retry-After": "3600" } },
      );
    }

    const result = await runMedoraAiTask(context.principal, aiBody, {
      NODE_ENV: process.env.NODE_ENV,
      MEDORA_AI_MODE: process.env.MEDORA_AI_MODE,
      MEDORA_AI_PROCESSING_APPROVED: process.env.MEDORA_AI_PROCESSING_APPROVED,
      MEDORA_AI_APPROVED_SECTORS: process.env.MEDORA_AI_APPROVED_SECTORS,
      MEDORA_MISTRAL_TRAINING_OPTOUT_CONFIRMED: process.env.MEDORA_MISTRAL_TRAINING_OPTOUT_CONFIRMED,
      MEDORA_MISTRAL_ZDR_CONFIRMED: process.env.MEDORA_MISTRAL_ZDR_CONFIRMED,
      MEDORA_AI_PROVIDER: process.env.MEDORA_AI_PROVIDER,
      MEDORA_MISTRAL_API_KEY: process.env.MEDORA_MISTRAL_API_KEY,
      MEDORA_GOOGLE_CLOUD_PROJECT: process.env.MEDORA_GOOGLE_CLOUD_PROJECT,
      MEDORA_GOOGLE_CLOUD_LOCATION: process.env.MEDORA_GOOGLE_CLOUD_LOCATION,
      MEDORA_GOOGLE_SERVICE_ACCOUNT_JSON: process.env.MEDORA_GOOGLE_SERVICE_ACCOUNT_JSON,
      MEDORA_AI_BASE_URL: process.env.MEDORA_AI_BASE_URL,
      MEDORA_AI_ALLOWED_HOSTS: process.env.MEDORA_AI_ALLOWED_HOSTS,
      MEDORA_AI_MODEL: process.env.MEDORA_AI_MODEL,
      MEDORA_AI_API_KEY: process.env.MEDORA_AI_API_KEY,
      MEDORA_AI_ACCESS_CLIENT_ID: process.env.MEDORA_AI_ACCESS_CLIENT_ID,
      MEDORA_AI_ACCESS_CLIENT_SECRET: process.env.MEDORA_AI_ACCESS_CLIENT_SECRET,
      MEDORA_AI_TIMEOUT_MS: process.env.MEDORA_AI_TIMEOUT_MS,
    });
    if (!result.ok) {
      await admin.rpc("release_organization_ai_budget", { p_reservation_id: reservationId });
      const status = result.reason === "ai_not_configured" || result.reason === "processing_not_approved" ? 503 :
        result.reason === "invalid_request" ? 400 :
        result.reason === "unauthenticated_or_unauthorized" ? 403 : 502;
      return jsonError(result.reason, status);
    }

    if (result.provider !== configuredProvider) {
      await admin.rpc("release_organization_ai_budget", { p_reservation_id: reservationId });
      return jsonError("Il provider AI restituito non corrisponde a quello autorizzato.", 502);
    }
    const estimatedCostUsdMicros = estimateMedoraAiCostUsdMicros(
      result.provider, result.usage.inputTokens, result.usage.outputTokens, process.env,
    );
    if (estimatedCostUsdMicros === null) {
      await admin.rpc("release_organization_ai_budget", { p_reservation_id: reservationId });
      return jsonError("Consumo AI non valido. Il risultato non è stato consegnato.", 502);
    }

    const { data: budgetSettled, error: budgetSettlementError } = await admin.rpc(
      "settle_organization_ai_budget",
      {
        p_reservation_id: reservationId,
        p_actor_subject: userData.user.id,
        p_task: input.task,
        p_provider: result.provider,
        p_model: result.model,
        p_input_tokens: result.usage.inputTokens,
        p_output_tokens: result.usage.outputTokens,
        p_total_tokens: result.usage.totalTokens,
        p_actual_cost_usd_micros: estimatedCostUsdMicros,
        p_pricing_version: aiPricing.pricingVersion,
      },
    );
    if (budgetSettlementError || budgetSettled !== true) {
      await admin.rpc("release_organization_ai_budget", { p_reservation_id: reservationId });
      return jsonError("Impossibile confermare il consumo AI nel budget dello studio. Il risultato non è stato consegnato.", 503);
    }

    // Record successful AI use without storing patient text, prompts or outputs.
    // The audit entry is required before the result is released to the browser.
    const { error: completionAuditError } = await admin.from("audit_events").insert({
      organization_id: context.principal.organizationId,
      department_id: auditDepartmentId,
      actor_subject: userData.user.id,
      action: "ai_task_completed",
      resource_type: "ai_task",
      metadata: {
        task: input.task,
        model: result.model,
        output_characters: result.text.length,
        human_review_required: true,
        source: input.documentId === undefined ? "manual_text" : "private_document",
      },
    });
    if (completionAuditError) {
      return jsonError("Registro di sicurezza non disponibile. Il risultato non è stato consegnato.", 503);
    }

    return NextResponse.json({
      text: result.text,
      model: result.model,
      humanReviewRequired: true,
    }, { headers: noStore });
  } catch {
    // If a request crashes after reserving but before settlement, release its
    // slot immediately. The database expiry job remains a final safety net.
    if (releaseBudgetReservation) {
      try {
        await releaseBudgetReservation();
      } catch {
        // Do not expose internal errors or patient content; expiry will recover it.
      }
    }
    // Never log prompts, patient content, credentials or provider responses.
    return jsonError("Servizio temporaneamente non disponibile.", 503);
  }
}
