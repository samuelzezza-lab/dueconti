import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { extractMedoraDocument, isMedoraOcrConfigured } from "../src/server/medora/document-ocr";

const bytes = new TextEncoder().encode("%PDF-1.7 safe sample");
const sha256 = createHash("sha256").update(bytes).digest("hex");
const env = {
  MEDORA_AV_SCANNER_URL: "https://scanner.example.test/scan",
  MEDORA_AV_SCANNER_TOKEN: "x".repeat(40),
  MEDORA_AV_SCANNER_ALLOWED_HOSTS: "scanner.example.test",
};
const extraction = {
  status: "extracted",
  engine: "tesseract",
  method: "ocr_pdf_ita_eng",
  pages: [{ page: 1, text: "Referto sintetico di prova." }, { page: 2, text: "Seconda pagina." }],
  pageCount: 2,
  sha256,
};

describe("Sanità360 private OCR gateway", () => {
  it("uses the same allowlisted scanner base for /scan and /extract", () => {
    expect(isMedoraOcrConfigured(env)).toBe(true);
    expect(isMedoraOcrConfigured({ ...env, MEDORA_AV_SCANNER_URL: "https://scanner.example.test/unexpected" })).toBe(false);
  });

  it("fails closed when the private scanner is not configured", async () => {
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, {}))
      .resolves.toEqual({ ok: false, reason: "not_configured" });
  });

  it("posts document bytes only to the allowlisted private scanner", async () => {
    const fetcher = vi.fn<typeof fetch>(async (_input, _init) => new Response(JSON.stringify(extraction), { status: 200 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, fetcher))
      .resolves.toMatchObject({
        ok: true,
        pageCount: 2,
        method: "ocr_pdf_ita_eng",
        text: "[Pagina 1]\nReferto sintetico di prova.\n\n[Pagina 2]\nSeconda pagina.",
      });
    expect(fetcher).toHaveBeenCalledOnce();
    expect(String(fetcher.mock.calls[0][0])).toBe("https://scanner.example.test/extract");
    expect((fetcher.mock.calls[0][1]?.headers as Record<string, string>)["X-Content-SHA256"]).toBe(sha256);
  });

  it("rejects mismatched hashes, malformed pages and oversized responses", async () => {
    const mismatch = vi.fn<typeof fetch>(async (_input, _init) => new Response(JSON.stringify({ ...extraction, sha256: "0".repeat(64) }), { status: 200 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, mismatch))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
    const malformed = vi.fn<typeof fetch>(async (_input, _init) => new Response(JSON.stringify({ ...extraction, pageCount: 40 }), { status: 200 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, malformed))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
    const oversized = vi.fn<typeof fetch>(async (_input, _init) => new Response("x".repeat(400_001), { status: 200 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, oversized))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
  });

  it("rejects duplicated, missing or out-of-order OCR page numbers", async () => {
    for (const pages of [
      [{ page: 1, text: "Pagina uno." }, { page: 1, text: "Duplicata." }],
      [{ page: 1, text: "Pagina uno." }, { page: 3, text: "Pagina tre." }],
      [{ page: 2, text: "Pagina due." }, { page: 1, text: "Pagina uno." }],
    ]) {
      const fetcher = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ ...extraction, pages }), { status: 200 }));
      await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, fetcher))
        .resolves.toEqual({ ok: false, reason: "invalid_response" });
    }
  });

  it("does not accept public, redirected or failed extraction services", async () => {
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, {
      ...env, MEDORA_AV_SCANNER_URL: "https://untrusted.example/extract",
    })).resolves.toEqual({ ok: false, reason: "not_configured" });
    const failed = vi.fn<typeof fetch>(async (_input, _init) => new Response(null, { status: 503 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, failed))
      .resolves.toEqual({ ok: false, reason: "unavailable" });
  });

  it("rejects OCR pages that contain only whitespace instead of treating page labels as extracted text", async () => {
    const blank = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      ...extraction,
      pages: [{ page: 1, text: "  " }, { page: 2, text: "\n\t" }],
      pageCount: 2,
    }), { status: 200 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, blank))
      .resolves.toEqual({ ok: false, reason: "no_text" });
  });

  it("rejects OCR output above the downstream 120 KB limit instead of silently truncating pages", async () => {
    const oversizedPages = Array.from({ length: 11 }, (_, index) => ({
      page: index + 1,
      text: "x".repeat(12_000),
    }));
    const oversized = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      ...extraction,
      pages: oversizedPages,
      pageCount: oversizedPages.length,
    }), { status: 200 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, oversized))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
  });

  it("rejects an OCR response stream that fails while being read", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => new Response(new ReadableStream<Uint8Array>({
      start(controller) { controller.error(new Error("OCR stream interrupted")); },
    }), { status: 200 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, fetcher))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
  });

  it("rejects non-UTF-8 scanner output instead of replacing invalid bytes", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => new Response(new Uint8Array([0xff, 0xfe]), { status: 200 }));
    await expect(extractMedoraDocument(bytes, "application/pdf", sha256, env, fetcher))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
  });

});
