import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { isMedoraScannerConfigured, scanMedoraDocument } from "../src/server/medora/document-scanner";

const bytes = new TextEncoder().encode("%PDF-1.7 safe sample");
const sha256 = createHash("sha256").update(bytes).digest("hex");
const env = {
  MEDORA_AV_SCANNER_URL: "https://scanner.example.test/scan",
  MEDORA_AV_SCANNER_TOKEN: "x".repeat(40),
  MEDORA_AV_SCANNER_ALLOWED_HOSTS: "scanner.example.test",
};
const clean = {
  status: "clean", engine: "clamav", engineVersion: "1.4.3",
  signatureUpdatedAt: new Date().toISOString(), sha256,
};

describe("Sanità360 malware scanner gate", () => {
  it("reports readiness only for an HTTPS allowlisted endpoint with a strong token", () => {
    expect(isMedoraScannerConfigured(env)).toBe(true);
    expect(isMedoraScannerConfigured({ ...env, MEDORA_AV_SCANNER_TOKEN: "short" })).toBe(false);
    expect(isMedoraScannerConfigured({ ...env, MEDORA_AV_SCANNER_ALLOWED_HOSTS: "" })).toBe(false);
  });

  it("fails closed when no scanner is configured", async () => {
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, {}))
      .resolves.toEqual({ ok: false, reason: "not_configured" });
  });

  it("rejects unapproved hosts and non-HTTPS scanner endpoints", async () => {
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, {
      ...env, MEDORA_AV_SCANNER_URL: "http://scanner.example.test/scan",
    })).resolves.toEqual({ ok: false, reason: "invalid_configuration" });
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, {
      ...env, MEDORA_AV_SCANNER_URL: "https://attacker.example/scan",
    })).resolves.toEqual({ ok: false, reason: "invalid_configuration" });
  });

  it("sends bytes only to the allowlisted scanner and requires a matching clean checksum", async () => {
    const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) =>
      new Response(JSON.stringify(clean), { status: 200 }));
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, env, fetcher as typeof fetch))
      .resolves.toMatchObject({ ok: true, engine: "clamav", sha256 });
    expect(fetcher).toHaveBeenCalledOnce();
    expect((fetcher.mock.calls[0][1]?.headers as Record<string, string>)["X-Content-SHA256"]).toBe(sha256);
  });

  it("rejects infected files, scanner errors, mismatched checksums and stale signatures", async () => {
    const infected = vi.fn(async () => new Response(JSON.stringify({ ...clean, status: "infected" }), { status: 200 }));
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, env, infected as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "infected" });
    const mismatch = vi.fn(async () => new Response(JSON.stringify({ ...clean, sha256: "0".repeat(64) }), { status: 200 }));
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, env, mismatch as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
    const stale = vi.fn(async () => new Response(JSON.stringify({
      ...clean, signatureUpdatedAt: "2020-01-01T00:00:00.000Z",
    }), { status: 200 }));
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, env, stale as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "unavailable" });
  });

  it("rejects scanner redirects and timeouts", async () => {
    const redirect = vi.fn(async () => new Response(null, { status: 302 }));
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, env, redirect as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "unavailable" });
    const timeout = vi.fn(async () => { throw new Error("timeout"); });
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, env, timeout as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "unavailable" });
  });

  it("rejects scanner responses larger than the 4 KB verdict limit", async () => {
    const oversized = vi.fn(async () => new Response("x".repeat(4097), { status: 200 }));
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, env, oversized as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
  });


  it("rejects antivirus signatures dated too far in the future", async () => {
    const future = vi.fn(async () => new Response(JSON.stringify({
      ...clean, signatureUpdatedAt: new Date(Date.now() + 10 * 60_000).toISOString(),
    }), { status: 200 }));
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, env, future as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "unavailable" });
  });

  it("rejects an antivirus verdict stream that fails while being read", async () => {
    const fetcher = vi.fn(async () => new Response(new ReadableStream<Uint8Array>({
      start(controller) { controller.error(new Error("scanner stream interrupted")); },
    }), { status: 200 }));
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, env, fetcher as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
  });

  it("rejects non-UTF-8 antivirus verdict bodies", async () => {
    const fetcher = vi.fn(async () => new Response(new Uint8Array([0xff, 0xfe]), { status: 200 }));
    await expect(scanMedoraDocument(bytes, "application/pdf", sha256, env, fetcher as typeof fetch))
      .resolves.toEqual({ ok: false, reason: "invalid_response" });
  });

});
