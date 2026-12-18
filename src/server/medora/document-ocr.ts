import { createHash } from "node:crypto";
import { z } from "zod";
import { parseMedoraScannerAllowedHosts } from "./document-scanner";

type OcrEnvironment = Record<string, string | undefined>;

const responseSchema = z.object({
  status: z.literal("extracted"),
  engine: z.literal("tesseract"),
  method: z.enum(["testo_digitale", "testo_rtf", "testo_pdf", "ocr_pdf_ita_eng", "ocr_immagine_ita_eng"]),
  pages: z.array(z.object({
    page: z.number().int().min(1).max(30),
    text: z.string().max(12_000),
  }).strict()).min(1).max(30),
  pageCount: z.number().int().min(1).max(30),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
}).strict().superRefine((value, context) => {
  value.pages.forEach((page, index) => {
    if (page.page !== index + 1) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["pages", index, "page"],
        message: "OCR pages must be unique, ordered, and contiguous from page one.",
      });
    }
  });
});

export type MedoraOcrResult =
  | { ok: true; text: string; pageCount: number; method: string; sha256: string }
  | { ok: false; reason: "not_configured" | "invalid_response" | "unavailable" | "no_text" };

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

function scannerConfig(env: OcrEnvironment) {
  const rawUrl = env.MEDORA_AV_SCANNER_URL?.trim();
  const token = env.MEDORA_AV_SCANNER_TOKEN;
  const hosts = parseMedoraScannerAllowedHosts(env.MEDORA_AV_SCANNER_ALLOWED_HOSTS);
  if (!rawUrl || !token || token.length < 32 || !hosts) return null;
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
        !["", "/", "/scan"].includes(url.pathname.replace(/\/$/, "")) ||
        !hosts.includes(url.hostname.toLowerCase())) return null;
    return { url: url.origin, token };
  } catch {
    return null;
  }
}

export function isMedoraOcrConfigured(env: OcrEnvironment): boolean {
  return scannerConfig(env) !== null;
}

export async function extractMedoraDocument(
  bytes: Uint8Array,
  mediaType: string,
  expectedSha256: string,
  env: OcrEnvironment,
  fetcher: typeof fetch = fetch,
): Promise<MedoraOcrResult> {
  const config = scannerConfig(env);
  if (!config) return { ok: false, reason: "not_configured" };
  if (bytes.byteLength < 1 || bytes.byteLength > 15 * 1024 * 1024 ||
      !/^[a-f0-9]{64}$/.test(expectedSha256) ||
      createHash("sha256").update(bytes).digest("hex") !== expectedSha256) {
    return { ok: false, reason: "invalid_response" };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120_000);
  try {
    const response = await fetcher(`${config.url}/extract`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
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
    const raw = await readBoundedResponse(response, 400_000);
    if (raw === null) return { ok: false, reason: "invalid_response" };
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { return { ok: false, reason: "invalid_response" }; }
    const result = responseSchema.safeParse(parsed);
    if (!result.success || result.data.sha256 !== expectedSha256 || result.data.pageCount !== result.data.pages.length) {
      return { ok: false, reason: "invalid_response" };
    }
    const readablePages = result.data.pages.filter((page) => page.text.trim().length > 0);
    if (readablePages.length === 0) return { ok: false, reason: "no_text" };
    const text = readablePages.map((page) => `[Pagina ${page.page}]\n${page.text.trim()}`).join("\n\n");
    if (!text) return { ok: false, reason: "no_text" };
    // Never silently truncate OCR: downstream AI must receive either the
    // complete extracted text or an explicit failure requiring a smaller file.
    if (text.length > 120_000) return { ok: false, reason: "invalid_response" };
    return {
      ok: true,
      text,
      pageCount: result.data.pageCount,
      method: result.data.method,
      sha256: result.data.sha256,
    };
  } catch {
    return { ok: false, reason: "unavailable" };
  } finally {
    clearTimeout(timeout);
  }
}
