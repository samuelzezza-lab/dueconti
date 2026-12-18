import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { isMedoraScannerConfigured, parseMedoraScannerAllowedHosts, scanMedoraDocument } from "./document-scanner";

const bytes = new TextEncoder().encode("documento di prova");
const sha256 = createHash("sha256").update(bytes).digest("hex");
const env = {
  MEDORA_AV_SCANNER_URL: "https://scanner.internal.example/scan",
  MEDORA_AV_SCANNER_TOKEN: "x".repeat(40),
  MEDORA_AV_SCANNER_ALLOWED_HOSTS: "scanner.internal.example",
};

function cleanResponse(overrides: Record<string, unknown> = {}) {
  return new Response(JSON.stringify({
    status: "clean",
    engine: "clamav",
    engineVersion: "1.4.2",
    signatureUpdatedAt: new Date().toISOString(),
    sha256,
    ...overrides,
  }), { status: 200, headers: { "content-type": "application/json" } });
}

describe("Sanità360 document antivirus boundary", () => {
  it("rejects malformed, empty and duplicate scanner host allowlists", () => {
    expect(parseMedoraScannerAllowedHosts("scanner.internal.example")).toEqual(["scanner.internal.example"]);
    expect(parseMedoraScannerAllowedHosts("scanner.internal.example,ocr.internal.example")).toEqual([
      "scanner.internal.example", "ocr.internal.example",
    ]);
    expect(parseMedoraScannerAllowedHosts("scanner.internal.example,")).toBeNull();
    expect(parseMedoraScannerAllowedHosts("scanner.internal.example,scanner.internal.example")).toBeNull();
    expect(parseMedoraScannerAllowedHosts("*.internal.example")).toBeNull();
    expect(parseMedoraScannerAllowedHosts("https://scanner.internal.example")).toBeNull();
    expect(parseMedoraScannerAllowedHosts("x".repeat(2049))).toBeNull();
  });

  it("requires a TLS endpoint, allowlisted host and strong server token", () => {
    expect(isMedoraScannerConfigured(env)).toBe(true);
    expect(isMedoraScannerConfigured({ ...env, MEDORA_AV_SCANNER_ALLOWED_HOSTS: "other.example" })).toBe(false);
    expect(isMedoraScannerConfigured({ ...env, MEDORA_AV_SCANNER_URL: "http://scanner.internal.example/scan" })).toBe(false);
    expect(isMedoraScannerConfigured({ ...env, MEDORA_AV_SCANNER_TOKEN: "short" })).toBe(false);
    expect(isMedoraScannerConfigured({ ...env, MEDORA_AV_SCANNER_URL: "https://scanner.internal.example/admin" })).toBe(false);
    expect(isMedoraScannerConfigured({ ...env, MEDORA_AV_SCANNER_URL: "https://scanner.internal.example/scan?debug=true" })).toBe(false);
    expect(isMedoraScannerConfigured({ ...env, MEDORA_AV_SCANNER_URL: "https://user:pass@scanner.internal.example/scan" })).toBe(false);
  });

  it("accepts only a clean verdict bound to the exact uploaded bytes", async () => {
    const fetcher = vi.fn<typeof fetch>(async () => cleanResponse());
    const result = await scanMedoraDocument(bytes, "application/pdf", sha256, env, fetcher);
    expect(result).toMatchObject({ ok: true, engine: "clamav", sha256 });
    expect(fetcher).toHaveBeenCalledOnce();
    const [url, init] = fetcher.mock.calls[0];
    expect(url).toBe(env.MEDORA_AV_SCANNER_URL);
    expect(new Headers(init?.headers).get("x-content-sha256")).toBe(sha256);
    expect(init?.redirect).toBe("error");
    expect(init?.cache).toBe("no-store");
  });

  it("rejects infected, stale and mismatched scanner responses", async () => {
    const infected = await scanMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => cleanResponse({ status: "infected" })));
    expect(infected).toEqual({ ok: false, reason: "infected" });

    const stale = await scanMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => cleanResponse({ signatureUpdatedAt: "2020-01-01T00:00:00.000Z" })));
    expect(stale).toEqual({ ok: false, reason: "unavailable" });

    const mismatch = await scanMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => cleanResponse({ sha256: "0".repeat(64) })));
    expect(mismatch).toEqual({ ok: false, reason: "invalid_response" });
  });

  it("does not call the scanner when the supplied checksum does not match the bytes", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const result = await scanMedoraDocument(bytes, "application/pdf", "0".repeat(64), env, fetcher);
    expect(result).toEqual({ ok: false, reason: "invalid_response" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("fails closed when the scanner is unavailable or not configured", async () => {
    const missing = await scanMedoraDocument(bytes, "application/pdf", sha256, {}, vi.fn());
    expect(missing).toEqual({ ok: false, reason: "not_configured" });
    const unavailable = await scanMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => new Response(null, { status: 503 })));
    expect(unavailable).toEqual({ ok: false, reason: "unavailable" });
  });

  it("rejects malformed, oversized and future-dated scanner responses", async () => {
    const malformed = await scanMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => new Response("{", { status: 200 })));
    expect(malformed).toEqual({ ok: false, reason: "invalid_response" });

    const oversized = await scanMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => new Response("x".repeat(4097), { status: 200 })));
    expect(oversized).toEqual({ ok: false, reason: "invalid_response" });

    const future = await scanMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => cleanResponse({
        signatureUpdatedAt: new Date(Date.now() + 10 * 60_000).toISOString(),
      })));
    expect(future).toEqual({ ok: false, reason: "unavailable" });
  });

  it("fails closed when the scanner request throws", async () => {
    const result = await scanMedoraDocument(bytes, "application/pdf", sha256, env,
      vi.fn<typeof fetch>(async () => { throw new Error("network failure"); }));
    expect(result).toEqual({ ok: false, reason: "unavailable" });
  });
});
