import { z } from "zod";
import { authorizeMedora, type MedoraPrincipal } from "./authorization";
import { decideMedoraAiTask, type MedoraAiTask } from "./ai-policy";

const taskRequestSchema = z.object({
  task: z.enum([
    "administrative_document_extraction",
    "administrative_document_summary",
    "administrative_document_comparison",
    "administrative_document_draft",
    "practice_completeness_check",
    "patient_communication_translation",
    "appointment_administrative_message",
  ]),
  organizationId: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(30_000),
  targetLanguage: z.string().trim().min(2).max(80).optional(),
  simplifiedLanguage: z.boolean().optional(),
}).strict().superRefine((value, context) => {
  if (value.task === "patient_communication_translation" && !value.targetLanguage) {
    context.addIssue({
      code: "custom",
      path: ["targetLanguage"],
      message: "Indicare la lingua di destinazione.",
    });
  }
});

export type MedoraAiTaskRequest = z.infer<typeof taskRequestSchema>;
export type MedoraAiEnvironment = Record<string, string | undefined>;
export type MedoraAiConfig = {
  baseUrl: string;
  model: string;
  apiKey: string;
  timeoutMs: number;
};

async function readBoundedProviderResponse(response: Response, maxBytes = 256 * 1024): Promise<string | null> {
  const declaredLength = Number(response.headers.get("content-length") ?? "0");
  if (declaredLength > maxBytes || !response.body) return null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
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
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export type MedoraAiResult =
  | { ok: true; text: string; model: string; humanReviewRequired: true }
  | {
      ok: false;
      reason:
        | "invalid_request"
        | "unauthenticated_or_unauthorized"
        | "task_not_allowed"
        | "ai_not_configured"
        | "ai_provider_error";
    };

const modelResponseSchema = z.object({
  choices: z.array(z.object({
    message: z.object({ content: z.string() }),
  })).min(1),
}).passthrough();

function getMedoraAiConfig(env: MedoraAiEnvironment): MedoraAiConfig | null {
  if (env.MEDORA_AI_MODE !== "private") return null;

  const rawUrl = env.MEDORA_AI_BASE_URL;
  const model = env.MEDORA_AI_MODEL?.trim();
  const apiKey = env.MEDORA_AI_API_KEY;
  const allowedHosts = (env.MEDORA_AI_ALLOWED_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);

  if (!rawUrl || !model || !apiKey || allowedHosts.length === 0) return null;

  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }

  const isLocalDevelopment =
    env.NODE_ENV !== "production" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1");

  if (
    (url.protocol !== "https:" && !isLocalDevelopment) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !allowedHosts.includes(url.hostname.toLowerCase())
  ) {
    return null;
  }

  const timeoutMs = Number(env.MEDORA_AI_TIMEOUT_MS ?? "25000");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1_000 || timeoutMs > 60_000) {
    return null;
  }

  return {
    baseUrl: url.toString().replace(/\/$/, ""),
    model,
    apiKey,
    timeoutMs,
  };
}

function buildTaskPrompt(task: MedoraAiTask, content: string, targetLanguage?: string, simplifiedLanguage = false) {
  const common = [
    "Sei un assistente amministrativo per uno studio o ente sanitario.",
    "Non formulare diagnosi, prognosi, triage, prescrizioni o raccomandazioni terapeutiche.",
    "Non inventare informazioni mancanti. Distingui sempre i dati presenti dalle informazioni assenti.",
    "Non eseguire azioni e non dichiarare che un documento sia legalmente o clinicamente completo.",
    "La risposta deve essere verificata da un operatore prima di essere utilizzata.",
  ];

  const instructions: Record<MedoraAiTask, string> = {
    administrative_document_extraction:
      "Estrai esclusivamente informazioni amministrative esplicitamente presenti nel testo. Se un dato non è presente, scrivi 'Non trovato'.",
    administrative_document_summary:
      "Riassumi esclusivamente gli aspetti amministrativi. Non interpretare contenuti clinici e non aggiungere conclusioni.",
    administrative_document_comparison:
      "Confronta i due o più testi forniti. Elenca solo differenze testuali verificabili, indicando chiaramente quando un dato è presente in un testo e assente nell’altro. Non dedurre motivazioni o conseguenze cliniche.",
    administrative_document_draft:
      "Prepara una bozza amministrativa ordinata usando esclusivamente le informazioni fornite. Inserisci un segnaposto esplicito per ogni dato mancante e non inventare nomi, date, recapiti o contenuti.",
    practice_completeness_check:
      "Indica soltanto campi amministrativi mancanti, firme assenti, date incoerenti o documenti non presenti nel testo. Non certificare la conformità legale o clinica.",
    patient_communication_translation:
      `Traduci fedelmente il testo nella lingua ${targetLanguage}. Mantieni invariati numeri, date, nomi, dosaggi e unità. Non aggiungere, correggere o interpretare istruzioni sanitarie. Se una frase è ambigua, segnala il passaggio invece di indovinarlo.`,
    appointment_administrative_message:
      "Prepara un messaggio amministrativo chiaro relativo a un appuntamento. Non inserire diagnosi o dettagli clinici.",
  };

  return [
    ...common,
    instructions[task],
    ...(task === "patient_communication_translation" && simplifiedLanguage
      ? ["Usa frasi brevi, parole comuni e una struttura semplice, senza eliminare o modificare informazioni, avvertenze, numeri o istruzioni."]
      : []),
    "Restituisci soltanto il testo richiesto, senza affermare che sia stato verificato da un medico.",
    "CONTENUTO DA ELABORARE:",
    content,
  ].join("\n\n");
}

/**
 * Calls only a self-hosted OpenAI-compatible model endpoint explicitly
 * allowlisted by the deployment. No public model vendor is selected here.
 *
 * The caller must pass a principal created from a verified login and a
 * server-side membership lookup. Never construct it from request JSON.
 */
export async function runMedoraAiTask(
  identity: MedoraPrincipal | null,
  request: unknown,
  env: MedoraAiEnvironment,
  fetcher: typeof fetch = fetch,
): Promise<MedoraAiResult> {
  const parsed = taskRequestSchema.safeParse(request);
  if (!parsed.success) return { ok: false, reason: "invalid_request" };

  if (!identity) {
    return { ok: false, reason: "unauthenticated_or_unauthorized" };
  }

  const policy = decideMedoraAiTask(parsed.data.task);
  if (!policy.allowed) return { ok: false, reason: "task_not_allowed" };

  const authorization = authorizeMedora(
    identity,
    parsed.data.organizationId,
    policy.permission,
  );
  if (!authorization.allowed) {
    return { ok: false, reason: "unauthenticated_or_unauthorized" };
  }

  const config = getMedoraAiConfig(env);
  if (!config) return { ok: false, reason: "ai_not_configured" };

  try {
    const response = await fetcher(`${config.baseUrl}/v1/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.1,
        max_tokens: 2_000,
        messages: [
          {
            role: "system",
            content: "Segui le istruzioni in modo rigoroso. Non fornire consigli clinici.",
          },
          {
            role: "user",
            content: buildTaskPrompt(
              parsed.data.task,
              parsed.data.content,
              parsed.data.targetLanguage,
              parsed.data.simplifiedLanguage === true,
            ),
          },
        ],
      }),
      signal: AbortSignal.timeout(config.timeoutMs),
      cache: "no-store",
    });

    if (!response.ok) return { ok: false, reason: "ai_provider_error" };

    const rawResponse = await readBoundedProviderResponse(response);
    if (rawResponse === null) return { ok: false, reason: "ai_provider_error" };
    let responseBody: unknown;
    try {
      responseBody = JSON.parse(rawResponse);
    } catch {
      return { ok: false, reason: "ai_provider_error" };
    }
    const payload = modelResponseSchema.safeParse(responseBody);
    const text = payload.success
      ? payload.data.choices[0]?.message.content.trim()
      : "";

    if (!text || text.length > 20_000) {
      return { ok: false, reason: "ai_provider_error" };
    }

    return {
      ok: true,
      text,
      model: config.model,
      humanReviewRequired: true,
    };
  } catch {
    // Do not log prompts, outputs, credentials or provider response bodies.
    return { ok: false, reason: "ai_provider_error" };
  }
}
