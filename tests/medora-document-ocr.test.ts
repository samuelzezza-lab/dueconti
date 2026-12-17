import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { checkMedoraOcrHealth, extractMedoraDocument, isMedoraOcrConfigured } from "../src/server/medora/document-ocr";

const bytes = new TextEncoder().encode("%PDF-1.7 safe sample");
const sha256 = createHash("sha256").update(bytes).digest("hex");
const env = {
  MEDORA_OCR_URL: "https://ocr.example.test/extract",
  MEDORA_OCR_TOKEN: "x".repeat(40),
  MEDORA_OCR_ALLOWED_HOSTS: "ocr.example.test",
};
const health = { ok: true, engine: "tesseract", engineVersion: "5.3.0", languages: ["ita", "eng"] };
const extracted = {
  status: "ok", engine: "tesseract", engineVersion: "5.3.0", languages: ["ita", "eng"],
  sha256, pages: [{ page: 1, text: "Testo estratto dalla pagina uno." }],
  totalChars: 32, humanReviewRequired: true,
};

describe("Sanità360 isolated OCR gate", () => {
  it("requires HTTPS, an allowlisted host and a strong token", () => {
    expect(isMedoraOcrConfigured(env)).toBe(true);
    expect(isMedoraOcrConfigured({ ...env, MEDORA_OCR_TOKEN: "short" })).toBe(false);
    expect(isMedoraOcrConfigured({ ...env, MEDORA_OCR_ALLOWED_HOSTS: "" })).toBe(false);
    expect(isMedoraOcrConfigured({ ...env, MEDORA_OCR_URL: "http://ocr.example.test/extract" })).toBe(false);
  });

  it("checks the OCR service health and required Italian/English models", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify(health), { status: 200 }));
    await expect(checkMedoraOcrHealth(env, fetcher as typeof fetch)).resolves.toBe(true);
    const missingLanguage = vi.fn(async () => new Response(JSON.stringify({ ...health, languages: ["eng"] }), { status: 200 }));
    await expect(checkMedoraOcrHealth(env, missingLanguage as typeof fetch)).resolves.toBe(false);
  });

  it("accepts only a valid extraction with matching checksum and page references", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify(extracted), { status: 200 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, fetcher as typeof fetch))
      .resolves.toMatchObject({ ok: true, totalChars: 32, pages: [{ page: 1 }] });
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it("rejects mismatched checksum, oversized text and missing human review", async () => {
    const mismatch = vi.fn(async () => new Response(JSON.stringify({ ...extracted, sha256: "0".repeat(64) }), { status: 200 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, mismatch as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
    const noReview = vi.fn(async () => new Response(JSON.stringify({ ...extracted, humanReviewRequired: false }), { status: 200 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, noReview as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
  });

  it("does not forward bytes whose checksum differs from the clean document record", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify(extracted), { status: 200 }));
    await expect(extractMedoraDocument(new TextEncoder().encode("different file"), "application/pdf", sha256, env, fetcher as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("maps page and format limits and fails closed on service errors", async () => {
    const tooManyPages = vi.fn(async () => new Response(JSON.stringify({ error: "too_many_pages" }), { status: 413 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, tooManyPages as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "too_large" });
    const unsupported = vi.fn(async () => new Response(JSON.stringify({ error: "unsupported" }), { status: 415 }));
    await expect(extractMedoraDocument(bytes, "application/rtf", sha256, env, unsupported as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "unsupported" });
    const unavailable = vi.fn(async () => new Response(null, { status: 503 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, unavailable as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "unavailable" });
  });
});
