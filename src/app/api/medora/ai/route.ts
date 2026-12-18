import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isActiveMedoraAuthSession } from "@/server/medora/auth-session";
import { resolveMedoraRequestContext, type MembershipRecord } from "@/server/medora/request-context";
import { decideMedoraAiTask } from "@/server/medora/ai-policy";
import { runMedoraAiTask } from "@/server/medora/ai-gateway";
import { consumeMedoraRateLimit } from "@/server/medora/rate-limit";
import { estimateMistralEuCostUsdMicros, MISTRAL_EU_PRICING_VERSION } from "@/server/medora/ai-usage";
import { readBoundedJson } from "@/server/medora/bounded-json";
import { isCanonicalUuid } from "@/server/medora/identifiers";
import { decodeStrictUtf8 } from "@/server/medora/strict-utf8";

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

    let aiBody: Record<string, unknown> = input;
    if (input.documentId !== undefined) {
      if (typeof input.documentId !== "string" ||
          !isCanonicalUuid(input.documentId)) {
        return jsonError("Documento non valido.", 400);
      }
      const { data: document, error: documentError } = await admin
        .from("documents")
        .select("id,organization_id,scan_status,extraction_status,extracted_text_key,extracted_page_count,extraction_method")
        .eq("id", input.documentId)
        .eq("organization_id", context.principal.organizationId)
        .maybeSingle();
      if (documentError) return jsonError("Impossibile verificare il documento.", 503);
      if (!document || document.scan_status !== "clean" || document.extraction_status !== "completed" ||
          typeof document.extracted_text_key !== "string") {
        return jsonError("Documento non disponibile per l'elaborazione.", 404);
      }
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
      aiBody = { task: input.task, organizationId: input.organizationId, content: combinedContent, ...(typeof input.targetLanguage === "string" ? { targetLanguage: input.targetLanguage } : {}) };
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

    const result = await runMedoraAiTask(context.principal, aiBody, {
      NODE_ENV: process.env.NODE_ENV,
      MEDORA_AI_MODE: process.env.MEDORA_AI_MODE,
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
      const status = result.reason === "ai_not_configured" ? 503 :
        result.reason === "invalid_request" ? 400 :
        result.reason === "unauthenticated_or_unauthorized" ? 403 : 502;
      return jsonError(result.reason, status);
    }

    // Persist only numeric usage metadata. Never store prompts, documents or AI output.
    // Mistral EU estimate uses the reviewed EU rates for this model; other providers
    // remain unpriced until their exact contract/rate card is configured.
    const estimatedCostUsdMicros = result.provider === "mistral_eu"
      ? estimateMistralEuCostUsdMicros(result.usage.inputTokens, result.usage.outputTokens)
      : null;
    if (result.provider === "mistral_eu" && estimatedCostUsdMicros === null) {
      return jsonError("Consumo AI non valido. Il risultato non è stato consegnato.", 502);
    }
    const pricingVersion = result.provider === "mistral_eu"
      ? MISTRAL_EU_PRICING_VERSION
      : null;
    const { error: usageError } = await admin.from("ai_usage_events").insert({
      organization_id: context.principal.organizationId,
      actor_subject: userData.user.id,
      task: input.task,
      provider: result.provider,
      model: result.model,
      input_tokens: result.usage.inputTokens,
      output_tokens: result.usage.outputTokens,
      total_tokens: result.usage.totalTokens,
      estimated_cost_usd_micros: estimatedCostUsdMicros,
      pricing_version: pricingVersion,
    });
    if (usageError) {
      return jsonError("Registro dei consumi AI non disponibile. Il risultato non è stato consegnato.", 503);
    }

    // Record successful AI use without storing patient text, prompts or outputs.
    // The audit entry is required before the result is released to the browser.
    const { error: completionAuditError } = await admin.from("audit_events").insert({
      organization_id: context.principal.organizationId,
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
    // Never log prompts, patient content, credentials or provider responses.
    return jsonError("Servizio temporaneamente non disponibile.", 503);
  }
}
