import { createHash } from "node:crypto";
import { z } from "zod";

export type OcrEnvironment = Record<string, string | undefined>;
export type OcrPage = { page: number; text: string };
export type OcrResult =
  | { ok: true; engine: "tesseract"; engineVersion: string; languages: string[]; sha256: string; pages: OcrPage[]; totalChars: number }
  | { ok: false; reason: "not_configured" | "invalid_configuration" | "unavailable" | "invalid_response" | "too_many_pages" | "too_large" | "unsupported" };

const languagesSchema = z.array(z.enum(["ita", "eng"])).min(2).max(2);
const supportedMediaTypes = new Set([
  "application/pdf", "application/rtf", "text/plain", "image/jpeg", "image/png",
  "image/webp", "image/heic", "image/heif", "image/avif", "image/tiff",
]);
const healthSchema = z.object({
  ok: z.literal(true),
  engine: z.literal("tesseract"),
  engineVersion: z.string().min(1).max(100),
  languages: languagesSchema,
}).strict();
const extractionSchema = z.object({
  status: z.literal("ok"),
  engine: z.literal("tesseract"),
  engineVersion: z.string().min(1).max(100),
  languages: languagesSchema,
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  pages: z.array(z.object({
    page: z.number().int().min(1).max(5),
    text: z.string().max(28_000),
  }).strict()).min(1).max(5),
  totalChars: z.number().int().min(0).max(28_000),
  humanReviewRequired: z.literal(true),
}).strict().superRefine((value, context) => {
  const actual = value.pages.reduce((sum, page) => sum + page.text.length, 0);
  if (actual !== value.totalChars) {
    context.addIssue({ code: "custom", path: ["totalChars"], message: "Il conteggio del testo non corrisponde." });
  }
});

function ocrEndpoint(env: OcrEnvironment): { url: string; token: string } | null {
  const rawUrl = env.MEDORA_OCR_URL?.trim();
  const token = env.MEDORA_OCR_TOKEN;
  const hosts = (env.MEDORA_OCR_ALLOWED_HOSTS ?? "")
    .split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);
  if (!rawUrl || !token || token.length < 32 || hosts.length === 0) return null;
  let url: URL;
  try { url = new URL(rawUrl); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
      !hosts.includes(url.hostname.toLowerCase())) return null;
  return { url: url.toString(), token };
}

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

export function isMedoraOcrConfigured(env: OcrEnvironment): boolean {
  return ocrEndpoint(env) !== null;
}

export async function checkMedoraOcrHealth(
  env: OcrEnvironment,
  fetcher: typeof fetch = fetch,
): Promise<boolean> {
  const endpoint = ocrEndpoint(env);
  if (!endpoint) return false;
  const healthUrl = new URL(endpoint.url);
  healthUrl.pathname = "/healthz";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5_000);
  try {
    const response = await fetcher(healthUrl, {
      method: "GET",
      headers: { Authorization: `Bearer ${endpoint.token}` },
      cache: "no-store",
      redirect: "error",
      signal: controller.signal,
    });
    if (!response.ok) return false;
    const raw = await readBoundedResponse(response, 2048);
    if (raw === null) return false;
    const parsed = healthSchema.safeParse(JSON.parse(raw));
    return parsed.success && parsed.data.languages.includes("ita") && parsed.data.languages.includes("eng");
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

/** Sends only a previously ClamAV-clean file to an allowlisted, private OCR service. */
export async function extractMedoraDocument(
  bytes: Uint8Array,
  mediaType: string,
  expectedSha256: string,
  env: OcrEnvironment,
  fetcher: typeof fetch = fetch,
): Promise<OcrResult> {
  const endpoint = ocrEndpoint(env);
  if (!endpoint) return { ok: false, reason: env.MEDORA_OCR_URL || env.MEDORA_OCR_TOKEN ? "invalid_configuration" : "not_configured" };
  if (!supportedMediaTypes.has(mediaType)) return { ok: false, reason: "unsupported" };
  if (bytes.byteLength < 1 || bytes.byteLength > 15 * 1024 * 1024 ||
      !/^[a-f0-9]{64}$/.test(expectedSha256) ||
      createHash("sha256").update(bytes).digest("hex") !== expectedSha256) {
    return { ok: false, reason: "invalid_response" };
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 65_000);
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
    const raw = await readBoundedResponse(response, 40_000);
    if (response.status === 413) return { ok: false, reason: "too_large" };
    if (response.status === 415) return { ok: false, reason: "unsupported" };
    if (!response.ok || raw === null) return { ok: false, reason: "unavailable" };
    let value: unknown;
    try { value = JSON.parse(raw); } catch { return { ok: false, reason: "invalid_response" }; }
    const parsed = extractionSchema.safeParse(value);
    if (!parsed.success || parsed.data.sha256 !== expectedSha256) return { ok: false, reason: "invalid_response" };
    return {
      ok: true,
      engine: parsed.data.engine,
      engineVersion: parsed.data.engineVersion,
      languages: parsed.data.languages,
      sha256: parsed.data.sha256,
      pages: parsed.data.pages,
      totalChars: parsed.data.totalChars,
    };
  } catch {
    return { ok: false, reason: "unavailable" };
  } finally {
    clearTimeout(timeout);
  }
}
