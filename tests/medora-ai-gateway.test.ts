import { describe, expect, it, vi } from "vitest";
import { runMedoraAiTask } from "../src/server/medora/ai-gateway";
import type { MedoraPrincipal } from "../src/server/medora/authorization";

const owner: MedoraPrincipal = {
  subject: "user-1",
  organizationId: "clinic-1",
  role: "owner",
  membershipActive: true,
};

const env = {
  NODE_ENV: "production",
  MEDORA_AI_MODE: "private",
  MEDORA_AI_BASE_URL: "https://ai.internal.example",
  MEDORA_AI_ALLOWED_HOSTS: "ai.internal.example",
  MEDORA_AI_MODEL: "medora-approved-model",
  MEDORA_AI_API_KEY: "test-secret",
};

describe("Medora private AI gateway", () => {
  it("fails closed when the caller has no verified identity", async () => {
    const result = await runMedoraAiTask(null, {
      task: "administrative_document_summary",
      organizationId: "clinic-1",
      content: "Test sintetico",
    }, env);
    expect(result).toEqual({ ok: false, reason: "unauthenticated_or_unauthorized" });
  });

  it("rejects access to another organization's data", async () => {
    const fetcher = vi.fn();
    const result = await runMedoraAiTask(owner, {
      task: "administrative_document_summary",
      organizationId: "clinic-2",
      content: "Test sintetico",
    }, env, fetcher);
    expect(result).toEqual({ ok: false, reason: "unauthenticated_or_unauthorized" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("does not call an endpoint outside the explicit private host allowlist", async () => {
    const fetcher = vi.fn();
    const result = await runMedoraAiTask(owner, {
      task: "administrative_document_summary",
      organizationId: "clinic-1",
      content: "Test sintetico",
    }, { ...env, MEDORA_AI_BASE_URL: "https://public-ai.example" }, fetcher);
    expect(result).toEqual({ ok: false, reason: "ai_not_configured" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("uses the private endpoint and marks the result for human review", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: "Riepilogo amministrativo sintetico." } }],
    }), { status: 200, headers: { "content-type": "application/json" } }));

    const result = await runMedoraAiTask(owner, {
      task: "administrative_document_summary",
      organizationId: "clinic-1",
      content: "Documento dimostrativo senza dati personali.",
    }, env, fetcher);

    expect(result).toEqual({
      ok: true,
      text: "Riepilogo amministrativo sintetico.",
      model: "medora-approved-model",
      humanReviewRequired: true,
    });
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toBe("https://ai.internal.example/v1/chat/completions");
  });

  it("supports administrative comparison and drafting with human review", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: "Differenze testuali: nessuna." } }],
    }), { status: 200, headers: { "content-type": "application/json" } }));
    const result = await runMedoraAiTask(owner, {
      task: "administrative_document_comparison",
      organizationId: "clinic-1",
      content: "DOCUMENTO A: Data 12/12/2026\\nDOCUMENTO B: Data 13/12/2026",
    }, env, fetcher);
    expect(result).toMatchObject({ ok: true, model: "medora-approved-model", humanReviewRequired: true });
    const body = JSON.parse(fetcher.mock.calls[0][1].body as string);
    expect(body.messages[1].content).toContain("Confronta i due o più testi");
  });

  it("requires a target language for patient communication translation", async () => {
    const fetcher = vi.fn();
    const result = await runMedoraAiTask(owner, {
      task: "patient_communication_translation",
      organizationId: "clinic-1",
      content: "Messaggio di prova",
    }, env, fetcher);
    expect(result).toEqual({ ok: false, reason: "invalid_request" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("adds a plain-language constraint only when requested for patient translations", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: "Traduzione semplice di prova." } }],
    }), { status: 200, headers: { "content-type": "application/json" } }));
    const result = await runMedoraAiTask(owner, {
      task: "patient_communication_translation",
      organizationId: "clinic-1",
      content: "Messaggio di prova",
      targetLanguage: "Inglese",
      simplifiedLanguage: true,
    }, env, fetcher);
    expect(result).toMatchObject({ ok: true, humanReviewRequired: true });
    const body = JSON.parse(fetcher.mock.calls[0][1].body as string);
    expect(body.messages[1].content).toContain("frasi brevi, parole comuni");
  });

  it("rejects oversized private-provider responses without parsing or returning them", async () => {
    const oversized = new Response(JSON.stringify({
      choices: [{ message: { content: "x".repeat(300_000) } }],
    }), { status: 200, headers: { "content-type": "application/json" } });
    const fetcher = vi.fn().mockResolvedValue(oversized);
    const result = await runMedoraAiTask(owner, {
      task: "administrative_document_summary",
      organizationId: "clinic-1",
      content: "Documento dimostrativo senza dati personali.",
    }, env, fetcher);
    expect(result).toEqual({ ok: false, reason: "ai_provider_error" });
  });

  it("rejects clinical tasks before making a provider request", async () => {
    const fetcher = vi.fn();
    const result = await runMedoraAiTask(owner, {
      task: "diagnosis",
      organizationId: "clinic-1",
      content: "Test sintetico",
    }, env, fetcher);
    expect(result).toEqual({ ok: false, reason: "invalid_request" });
    expect(fetcher).not.toHaveBeenCalled();
  });
});
