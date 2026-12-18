import { createHash } from "node:crypto";
import { z } from "zod";

export type ScannerEnvironment = Record<string, string | undefined>;
export type ScannerResult =
  | { ok: true; engine: "clamav"; engineVersion: string; signatureUpdatedAt: string; sha256: string }
  | { ok: false; reason: "not_configured" | "invalid_configuration" | "unavailable" | "infected" | "invalid_response" };

const responseSchema = z.object({
  status: z.enum(["clean", "infected", "error"]),
  engine: z.literal("clamav"),
  engineVersion: z.string().min(1).max(100),
  signatureUpdatedAt: z.string().datetime(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
}).strict();

async function readBoundedResponse(response: Response, maxBytes: number): Promise<string | null> {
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
  } catch {
    try { await reader.cancel(); } catch { /* The response stream may already be errored. */ }
    return null;
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

export function isMedoraScannerConfigured(env: ScannerEnvironment): boolean {
  return scannerEndpoint(env) !== null;
}

export function parseMedoraScannerAllowedHosts(value: string | undefined): string[] | null {
  if (!value || value.length > 2_048) return null;
  const entries = value.split(",").map((host) => host.trim().toLowerCase());
  const hostnamePattern = /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/;
  if (entries.length === 0 || entries.some((host) => !hostnamePattern.test(host))) return null;
  if (new Set(entries).size !== entries.length) return null;
  return entries;
}

function scannerEndpoint(env: ScannerEnvironment): { url: string; token: string } | null {
  const rawUrl = env.MEDORA_AV_SCANNER_URL?.trim();
  const token = env.MEDORA_AV_SCANNER_TOKEN;
  const hosts = parseMedoraScannerAllowedHosts(env.MEDORA_AV_SCANNER_ALLOWED_HOSTS);
  if (!rawUrl || !token || token.length < 32 || !hosts) return null;
  let url: URL;
  try { url = new URL(rawUrl); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
      url.pathname !== "/scan" || !hosts.includes(url.hostname.toLowerCase())) return null;
  return { url: url.toString(), token };
}

/** A file is accepted only after a private, TLS-protected ClamAV service returns a matching clean verdict. */
export async function scanMedoraDocument(
  bytes: Uint8Array,
  mediaType: string,
  expectedSha256: string,
  env: ScannerEnvironment,
  fetcher: typeof fetch = fetch,
): Promise<ScannerResult> {
  const endpoint = scannerEndpoint(env);
  if (!endpoint) return { ok: false, reason: env.MEDORA_AV_SCANNER_URL || env.MEDORA_AV_SCANNER_TOKEN ? "invalid_configuration" : "not_configured" };
  if (bytes.byteLength < 1 || bytes.byteLength > 15 * 1024 * 1024 ||
      !/^[a-f0-9]{64}$/.test(expectedSha256) ||
      createHash("sha256").update(bytes).digest("hex") !== expectedSha256) {
    return { ok: false, reason: "invalid_response" };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45_000);
  try {
    const response = await fetcher(endpoint.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${endpoint.token}`,
        "Content-Type": "application/octet-stream",
        "X-Content-SHA256": expectedSha256,
        "X-Detected-Media-Type": mediaType,
      },
      body: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    });
    if (!response.ok) return { ok: false, reason: "unavailable" };
    const raw = await readBoundedResponse(response, 4096);
    if (raw === null) return { ok: false, reason: "invalid_response" };
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { return { ok: false, reason: "invalid_response" }; }
    const result = responseSchema.safeParse(parsed);
    if (!result.success || result.data.sha256 !== expectedSha256) return { ok: false, reason: "invalid_response" };
    if (result.data.status === "infected") return { ok: false, reason: "infected" };
    if (result.data.status !== "clean") return { ok: false, reason: "unavailable" };
    const signatureDate = Date.parse(result.data.signatureUpdatedAt);
    if (!Number.isFinite(signatureDate) || signatureDate > Date.now() + 5 * 60_000 ||
        Date.now() - signatureDate > 48 * 60 * 60_000) return { ok: false, reason: "unavailable" };
    return {
      ok: true,
      engine: result.data.engine,
      engineVersion: result.data.engineVersion,
      signatureUpdatedAt: result.data.signatureUpdatedAt,
      sha256: result.data.sha256,
    };
  } catch {
    return { ok: false, reason: "unavailable" };
  } finally {
    clearTimeout(timeout);
  }
}
