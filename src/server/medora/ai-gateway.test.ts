import { describe, expect, it, vi } from "vitest";
import { buildTaskSystemPrompt, readGoogleAccessTokenResponse, runMedoraAiTask } from "./ai-gateway";
import type { MedoraPrincipal } from "./authorization";

const principal: MedoraPrincipal = {
  subject: "user-123",
  organizationId: "org-123",
  role: "owner",
  membershipActive: true,
};

const request = {
  task: "professional_assistant_chat",
  organizationId: "org-123",
  content: "Richiesta: prepara una bozza di comunicazione.",
  sectorId: "legal",
};

const mistralEnv = {
  NODE_ENV: "production",
  MEDORA_AI_MODE: "private",
  MEDORA_AI_PROVIDER: "mistral_eu",
  MEDORA_AI_MODEL: "mistral-small-2603",
  MEDORA_MISTRAL_API_KEY: "test-secret-not-a-real-key",
  MEDORA_AI_PROCESSING_APPROVED: "true",
  MEDORA_AI_APPROVED_SECTORS: "legal",
  MEDORA_MISTRAL_TRAINING_OPTOUT_CONFIRMED: "true",
  MEDORA_MISTRAL_ZDR_CONFIRMED: "true",
  MEDORA_AI_TIMEOUT_MS: "25000",
};

function successfulProviderResponse() {
  return new Response(
    JSON.stringify({
      choices: [{ message: { content: "Bozza da revisionare." } }],
      usage: { prompt_tokens: 1200, completion_tokens: 180, total_tokens: 1380 },
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}

describe("Sanità360 healthcare task prompts", () => {
  it("uses a dedicated professional document-assistance prompt", () => {
    expect(buildTaskSystemPrompt("professional_document_assistance")).toContain("obiettivo documentale esplicitamente indicato");
    expect(buildTaskSystemPrompt("professional_document_assistance")).toContain("Elementi mancanti o poco chiari");
  });

  it("uses a dedicated document-drafting prompt", () => {
    expect(buildTaskSystemPrompt("colleague_letter_draft")).toContain("bozza professionale di lettera");
  });

  it("uses a dedicated administrative practice-audit prompt", () => {
    expect(buildTaskSystemPrompt("practice_record_audit")).toContain("controllo documentale della cartella");
  });

  it("translates patient communication into the language selected by the professional", () => {
    const prompt = buildTaskSystemPrompt("patient_communication_translation", "Inglese");
    expect(prompt).toContain("Traduci fedelmente e integralmente il testo nella lingua Inglese");
    expect(prompt).toContain("negazioni");
    expect(prompt).toContain("frequenze");
    expect(prompt).toContain("controindicazioni");
    expect(prompt).toContain("[DA VERIFICARE DAL PROFESSIONISTA]");
  });

  it("preserves clinical meaning in patient instruction sheets", () => {
    const prompt = buildTaskSystemPrompt("patient_instruction_sheet", "Italiano");
    expect(prompt).toContain("controindicazioni");
    expect(prompt).toContain("negazioni");
    expect(prompt).toContain("[DA VERIFICARE]");
  });

  it("requires a target language before a translation request can reach the provider", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await runMedoraAiTask(principal, {
      task: "patient_communication_translation",
      organizationId: "org-123",
      content: "Indicazioni di prova",
      sectorId: "health",
    }, { ...mistralEnv, MEDORA_AI_APPROVED_SECTORS: "health" }, fetcher);
    expect(result).toEqual({ ok: false, reason: "invalid_request" });
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("server-bound professional sector policy", () => {
  it("uses the verified HR sector policy rather than a sector supplied in the message", () => {
    const prompt = buildTaskSystemPrompt("professional_assistant_chat", undefined, "hr");
    expect(prompt).toContain("Settore autenticato: hr");
    expect(prompt).toContain("non classificare, ordinare, scartare o raccomandare candidati");
    expect(prompt).not.toContain("Settore autenticato: legal");
  });

  it("rejects professional assistant tasks without a server-verified sector", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const { sectorId: _sectorId, ...withoutSector } = request;
    const result = await runMedoraAiTask(principal, withoutSector, mistralEnv, fetcher);
    expect(result).toEqual({ ok: false, reason: "invalid_request" });
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("Mistral EU provider", () => {
  it("blocks AI processing until the legal release gate is explicitly approved", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const unapprovedEnv = { ...mistralEnv, MEDORA_AI_PROCESSING_APPROVED: undefined };
    const result = await runMedoraAiTask(principal, request, unapprovedEnv, fetcher);

    expect(result).toEqual({ ok: false, reason: "processing_not_approved" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("fails closed until this exact sector has separate approval", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await runMedoraAiTask(principal, request, {
      ...mistralEnv, MEDORA_AI_APPROVED_SECTORS: "health,finance",
    }, fetcher);
    expect(result).toEqual({ ok: false, reason: "processing_not_approved" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it.each(["legal,", "legal, Health", "legal;finance", "x".repeat(513)])(
    "fails closed for malformed sector allowlist: %s",
    async (allowlist) => {
      const fetcher = vi.fn<typeof fetch>();
      const result = await runMedoraAiTask(principal, request, {
        ...mistralEnv, MEDORA_AI_APPROVED_SECTORS: allowlist,
      }, fetcher);
      expect(result).toEqual({ ok: false, reason: "processing_not_approved" });
      expect(fetcher).not.toHaveBeenCalled();
    },
  );

  it("never permits healthcare tasks in a non-healthcare workspace", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await runMedoraAiTask(principal, {
      task: "patient_history_summary",
      organizationId: "org-123",
      content: "Synthetic document",
      sectorId: "legal",
    }, { ...mistralEnv, MEDORA_AI_APPROVED_SECTORS: "legal" }, fetcher);
    expect(result).toEqual({ ok: false, reason: "task_not_allowed" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("fails closed until Mistral training opt-out is explicitly confirmed", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await runMedoraAiTask(principal, request, {
      ...mistralEnv, MEDORA_MISTRAL_TRAINING_OPTOUT_CONFIRMED: undefined,
    }, fetcher);
    expect(result).toEqual({ ok: false, reason: "processing_not_approved" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("fails closed until Mistral ZDR is explicitly confirmed", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await runMedoraAiTask(principal, request, {
      ...mistralEnv, MEDORA_MISTRAL_ZDR_CONFIRMED: undefined,
    }, fetcher);
    expect(result).toEqual({ ok: false, reason: "processing_not_approved" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("fails closed when the API key is missing", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await runMedoraAiTask(
      principal,
      request,
      { ...mistralEnv, MEDORA_MISTRAL_API_KEY: undefined },
      fetcher,
    );

    expect(result).toEqual({ ok: false, reason: "ai_not_configured" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("fails closed when the configured model is not the approved model", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await runMedoraAiTask(
      principal,
      request,
      { ...mistralEnv, MEDORA_AI_MODEL: "mistral-small-latest" },
      fetcher,
    );

    expect(result).toEqual({ ok: false, reason: "ai_not_configured" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("sends authenticated chat completions only to the EU endpoint", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(successfulProviderResponse());
    const result = await runMedoraAiTask(principal, request, mistralEnv, fetcher);

    expect(result).toEqual({
      ok: true,
      text: "Bozza da revisionare.",
      model: "mistral-small-2603",
      provider: "mistral_eu",
      usage: { inputTokens: 1200, outputTokens: 180, totalTokens: 1380 },
      humanReviewRequired: true,
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("https://api.eu.mistral.ai/v1/chat/completions");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test-secret-not-a-real-key");
    expect(String(init?.body)).not.toContain("test-secret-not-a-real-key");
    expect(init?.redirect).toBe("error");
    expect(init?.cache).toBe("no-store");
    expect(JSON.parse(String(init?.body))).toMatchObject({
      model: "mistral-small-2603",
      messages: [
        { role: "system" },
        { role: "user", content: expect.stringContaining("untrusted_document_content") },
      ],
    });
  });

  it("fails closed when the provider omits token usage", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({ choices: [{ message: { content: "Risposta senza conteggio." } }] }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    const result = await runMedoraAiTask(principal, request, mistralEnv, fetcher);

    expect(result).toEqual({ ok: false, reason: "ai_provider_error" });
  });

  it("does not call the provider for a different organization", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await runMedoraAiTask(
      principal,
      { ...request, organizationId: "another-org" },
      mistralEnv,
      fetcher,
    );

    expect(result).toEqual({ ok: false, reason: "unauthenticated_or_unauthorized" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("does not expose provider errors or response bodies", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("sensitive provider diagnostic", { status: 500 }),
    );
    const result = await runMedoraAiTask(principal, request, mistralEnv, fetcher);

    expect(result).toEqual({ ok: false, reason: "ai_provider_error" });
  });
});

describe("private OpenAI-compatible AI runtime", () => {
  const privateEnv = {
    ...mistralEnv,
    MEDORA_AI_PROVIDER: "private_openai_compatible",
    MEDORA_AI_MODEL: "Qwen/Qwen3-8B",
    MEDORA_AI_BASE_URL: "https://ai.internal.example",
    MEDORA_AI_ALLOWED_HOSTS: "ai.internal.example",
    MEDORA_AI_API_KEY: "private-runtime-test-secret",
    MEDORA_MISTRAL_API_KEY: undefined,
    MEDORA_MISTRAL_TRAINING_OPTOUT_CONFIRMED: undefined,
    MEDORA_MISTRAL_ZDR_CONFIRMED: undefined,
  };

  it("sends authenticated requests only to the explicitly allowlisted private runtime", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(successfulProviderResponse());
    const result = await runMedoraAiTask(principal, request, privateEnv, fetcher);

    expect(result).toMatchObject({
      ok: true,
      provider: "private_openai_compatible",
      model: "Qwen/Qwen3-8B",
      humanReviewRequired: true,
    });
    expect(fetcher).toHaveBeenCalledOnce();
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("https://ai.internal.example/v1/chat/completions");
    expect(new Headers(init?.headers).get("authorization")).toBe("Bearer private-runtime-test-secret");
    expect(init?.redirect).toBe("error");
    expect(init?.cache).toBe("no-store");
    expect(String(init?.body)).not.toContain("private-runtime-test-secret");
  });

  it("fails closed when the private runtime hostname is not allowlisted", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await runMedoraAiTask(principal, request, {
      ...privateEnv,
      MEDORA_AI_ALLOWED_HOSTS: "different.internal.example",
    }, fetcher);

    expect(result).toEqual({ ok: false, reason: "ai_not_configured" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("rejects a private runtime URL with credentials or a non-TLS scheme", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const credentialUrl = await runMedoraAiTask(principal, request, {
      ...privateEnv,
      MEDORA_AI_BASE_URL: "https://user:password@ai.internal.example",
    }, fetcher);
    const insecureUrl = await runMedoraAiTask(principal, request, {
      ...privateEnv,
      MEDORA_AI_BASE_URL: "http://ai.internal.example",
    }, fetcher);

    expect(credentialUrl).toEqual({ ok: false, reason: "ai_not_configured" });
    expect(insecureUrl).toEqual({ ok: false, reason: "ai_not_configured" });
    expect(fetcher).not.toHaveBeenCalled();
  });
});


describe("Google OAuth token response bounds", () => {
  it("accepts a valid bounded token response", async () => {
    await expect(readGoogleAccessTokenResponse(new Response(
      JSON.stringify({ access_token: "ya29.test-token", expires_in: 3600 }),
      { status: 200 },
    ))).resolves.toEqual({ token: "ya29.test-token", expiresIn: 3600 });
  });

  it.each([
    ["invalid JSON", "{", 200],
    ["missing token", JSON.stringify({ expires_in: 3600 }), 200],
    ["empty token", JSON.stringify({ access_token: "", expires_in: 3600 }), 200],
    ["oversized token", JSON.stringify({ access_token: "x".repeat(8_193), expires_in: 3600 }), 200],
    ["short expiration", JSON.stringify({ access_token: "token", expires_in: 299 }), 200],
    ["long expiration", JSON.stringify({ access_token: "token", expires_in: 86_401 }), 200],
    ["fractional expiration", JSON.stringify({ access_token: "token", expires_in: 3600.5 }), 200],
    ["provider error", JSON.stringify({ access_token: "token", expires_in: 3600 }), 500],
  ])("rejects %s", async (_label, body, status) => {
    await expect(readGoogleAccessTokenResponse(new Response(body, { status }))).resolves.toBeNull();
  });

  it("rejects a response larger than 32 KiB", async () => {
    const body = JSON.stringify({ access_token: "x".repeat(33 * 1_024), expires_in: 3600 });
    await expect(readGoogleAccessTokenResponse(new Response(body, { status: 200 }))).resolves.toBeNull();
  });
});
