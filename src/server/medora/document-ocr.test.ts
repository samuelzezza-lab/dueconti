import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { extractMedoraDocument, isMedoraOcrConfigured } from "./document-ocr";

const bytes = new TextEncoder().encode("documento di prova");
const sha256 = createHash("sha256").update(bytes).digest("hex");
const env = {
  MEDORA_AV_SCANNER_URL: "https://scanner.internal.example/scan",
  MEDORA_AV_SCANNER_TOKEN: "x".repeat(40),
  MEDORA_AV_SCANNER_ALLOWED_HOSTS: "scanner.internal.example",
};

function ocrResponse(overrides: Record<string, unknown> = {}) {
  return new Response(JSON.stringify({
    status: "extracted",
    engine: "tesseract",
    method: "testo_pdf",
    pages: [{ page: 1, text: "Indicazioni amministrative di esempio." }],
    pageCount: 1,
    sha256,
    ...overrides,
  }), { status: 200, headers: { "content-type": "application/json" } });
}

describe("Sanità360 private document text extraction", () => {
  it("requires the same allowlisted private TLS scanner service", () => {
    expect(isMedoraOcrConfigured(env)).toBe(true);
    expect(isMedoraOcrConfigured({ ...env, MEDORA_AV_SCANNER_URL: "http://scanner.internal.example/scan" })).toBe(false);
    expect(isMedoraOcrConfigured({ ...env, MEDORA_AV_SCANNER_ALLOWED_HOSTS: "" })).toBe(false);
  });

  it("extracts complete page-labelled text and binds the result to the file checksum", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => ocrResponse());
    const result = await extractMedoraDocument(bytes, "application/pdf", sha256, env, fetcher);
    expect(result).toMatchObject({
      ok: true,
      text: "[Pagina 1]\nIndicazioni amministrative di esempio.",
      pageCount: 1,
      method: "testo_pdf",
      sha256,
    });
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe("https://scanner.internal.example/extract");
    expect(new Headers(init?.headers).get("x-content-sha256")).toBe(sha256);
    expect(init?.redirect).toBe("error");
    expect(init?.cache).toBe("no-store");
  });

  it("rejects pages that are missing, duplicated, unordered or inconsistent", async () => {
    const missingPage = await extractMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => ocrResponse({ pages: [], pageCount: 0 })));
    expect(missingPage).toEqual({ ok: false, reason: "invalid_response" });

    const unordered = await extractMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => ocrResponse({
        pages: [{ page: 2, text: "seconda" }, { page: 1, text: "prima" }],
        pageCount: 2,
      })));
    expect(unordered).toEqual({ ok: false, reason: "invalid_response" });

    const wrongCount = await extractMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => ocrResponse({ pageCount: 2 })));
    expect(wrongCount).toEqual({ ok: false, reason: "invalid_response" });
  });

  it("rejects empty OCR text and checksum mismatches instead of sending partial content to AI", async () => {
    const empty = await extractMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => ocrResponse({ pages: [{ page: 1, text: "  " }] })));
    expect(empty).toEqual({ ok: false, reason: "no_text" });

    const mismatch = await extractMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => ocrResponse({ sha256: "0".repeat(64) })));
    expect(mismatch).toEqual({ ok: false, reason: "invalid_response" });
  });

  it("does not call OCR when the checksum is invalid and fails closed on service errors", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const invalid = await extractMedoraDocument(bytes, "application/pdf", "0".repeat(64), env, fetcher);
    expect(invalid).toEqual({ ok: false, reason: "invalid_response" });
    expect(fetcher).not.toHaveBeenCalled();

    const unavailable = await extractMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => new Response(null, { status: 503 })));
    expect(unavailable).toEqual({ ok: false, reason: "unavailable" });
  });

  it("rejects malformed, oversized and inconsistent OCR service responses", async () => {
    const malformed = await extractMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => new Response("{", { status: 200 })));
    expect(malformed).toEqual({ ok: false, reason: "invalid_response" });

    const oversized = await extractMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => new Response("x".repeat(400_001), { status: 200 })));
    expect(oversized).toEqual({ ok: false, reason: "invalid_response" });

    const tooManyChars = await extractMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => ocrResponse({
        pages: [{ page: 1, text: "x".repeat(120_001) }],
      })));
    expect(tooManyChars).toEqual({ ok: false, reason: "invalid_response" });
  });

  it("fails closed when the private OCR service request throws", async () => {
    const result = await extractMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => { throw new Error("network failure"); }));
    expect(result).toEqual({ ok: false, reason: "unavailable" });
  });
});
