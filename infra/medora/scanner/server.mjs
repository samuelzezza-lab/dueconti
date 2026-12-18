import { createHash, timingSafeEqual, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdtemp, readdir, stat, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import http from "node:http";
import { assertExtractedTextLimit } from "./text-limits.mjs";

const execFileAsync = promisify(execFile);
const token = process.env.MEDORA_SCANNER_TOKEN ?? "";
const port = Number(process.env.PORT ?? "8080");
const maxBytes = 15 * 1024 * 1024;
const maxPages = 30;
const maxExtractedChars = 120_000;
let activeScans = 0;
const allowedTypes = new Set([
  "application/pdf", "text/plain", "application/rtf", "image/jpeg",
  "image/png", "image/webp", "image/tiff", "image/heic", "image/heif", "image/avif",
]);
const json = (res, status, value) => {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" });
  res.end(JSON.stringify(value));
};
const safeEqual = (a, b) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};


async function cleanupStaleScanDirectories() {
  let entries;
  try { entries = await readdir(tmpdir(), { withFileTypes: true }); } catch { return; }
  const cutoff = Date.now() - 60 * 60 * 1000;
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith("sanita360-scan-")) continue;
    const directory = join(tmpdir(), entry.name);
    try {
      if ((await stat(directory)).mtimeMs < cutoff) await rm(directory, { recursive: true, force: true });
    } catch { /* Do not expose paths or file metadata in logs. */ }
  }
}

async function scannerMetadata() {
  const entries = await readdir("/var/lib/clamav");
  const databases = entries.filter((name) => /^(main|daily|bytecode)\.(cvd|cld)$/.test(name));
  if (!databases.length) throw new Error("signatures_missing");
  const dates = await Promise.all(databases.map(async (name) => (await stat(join("/var/lib/clamav", name))).mtimeMs));
  const latest = Math.max(...dates);
  if (!Number.isFinite(latest) || Date.now() - latest > 48 * 60 * 60 * 1000 || latest > Date.now() + 5 * 60 * 1000) {
    throw new Error("signatures_stale");
  }
  const { stdout } = await execFileAsync("clamdscan", ["--version"], { timeout: 5000, maxBuffer: 1024 });
  await execFileAsync("clamdscan", ["--no-summary", "/etc/hostname"], { timeout: 5000, maxBuffer: 1024 });
  const { stdout: languages } = await execFileAsync("tesseract", ["--list-langs"], { timeout: 5000, maxBuffer: 4096 });
  if (!/^ita$/m.test(languages) || !/^eng$/m.test(languages)) throw new Error("ocr_languages_missing");
  await execFileAsync("pdfinfo", ["-v"], { timeout: 5000, maxBuffer: 1024 });
  return { engineVersion: stdout.trim().slice(0, 100), signatureUpdatedAt: new Date(latest).toISOString() };
}

async function extractDocument(bytes, mediaType, directory) {
  const file = join(directory, randomUUID());
  await writeFile(file, bytes, { flag: "wx", mode: 0o600 });

  if (mediaType === "text/plain") {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return { pages: [{ page: 1, text: assertExtractedTextLimit(text, maxExtractedChars) }], method: "testo_digitale" };
  }

  if (mediaType === "application/rtf") {
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const text = raw.replace(/\\par\b/g, "\n").replace(/\\'[0-9a-f]{2}/gi, " ").replace(/\\[a-z]+-?\d* ?/gi, " ").replace(/[{}]/g, " ").replace(/\s+/g, " ").trim();
    return { pages: [{ page: 1, text: assertExtractedTextLimit(text, maxExtractedChars) }], method: "testo_rtf" };
  }

  if (mediaType === "application/pdf") {
    const { stdout: info } = await execFileAsync("pdfinfo", [file], { timeout: 10_000, maxBuffer: 16_384 });
    const pageMatch = info.match(/^Pages:\s+(\d+)\s*$/m);
    const pageCount = Number(pageMatch?.[1] ?? 0);
    if (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > maxPages) throw new Error("page_limit");

    const pages = [];
    let nativeText = "";
    try {
      const result = await execFileAsync("pdftotext", ["-layout", "-enc", "UTF-8", file, "-"], { timeout: 20_000, maxBuffer: 2 * 1024 * 1024 });
      nativeText = result.stdout;
    } catch {
      nativeText = "";
    }
    const nativePages = nativeText.split("\f").slice(0, pageCount);
    const hasUsefulText = nativePages.some((page) => page.replace(/\s/g, "").length >= 25);
    if (hasUsefulText) {
      let extractedChars = 0;
      for (let i = 0; i < pageCount; i += 1) {
        const pageText = assertExtractedTextLimit((nativePages[i] ?? "").trim(), 12_000);
        extractedChars += pageText.length;
        if (extractedChars > maxExtractedChars) throw new Error("text_limit");
        pages.push({ page: i + 1, text: pageText });
      }
      return { pages, method: "testo_pdf" };
    }

    for (let page = 1; page <= pageCount; page += 1) {
      const imageBase = join(directory, "page-" + page);
      await execFileAsync("pdftoppm", ["-f", String(page), "-l", String(page), "-r", "180", "-png", "-singlefile", file, imageBase], { timeout: 20_000, maxBuffer: 4096 });
      const { stdout } = await execFileAsync("tesseract", [imageBase + ".png", "stdout", "-l", "ita+eng", "--oem", "1", "--psm", "3"], { timeout: 30_000, maxBuffer: 64 * 1024 });
      pages.push({ page, text: assertExtractedTextLimit(stdout.trim(), 12_000) });
      if (pages.reduce((total, item) => total + item.text.length, 0) > maxExtractedChars) throw new Error("text_limit");
    }
    return { pages, method: "ocr_pdf_ita_eng" };
  }

  let imageFile = file;
  if (["image/heic", "image/heif", "image/avif"].includes(mediaType)) {
    imageFile = join(directory, randomUUID() + ".png");
    await execFileAsync("heif-convert", [file, imageFile], { timeout: 20_000, maxBuffer: 4096 });
  }
  const { stdout } = await execFileAsync("tesseract", [imageFile, "stdout", "-l", "ita+eng", "--oem", "1", "--psm", "3"], { timeout: 30_000, maxBuffer: 64 * 1024 });
  return { pages: [{ page: 1, text: assertExtractedTextLimit(stdout.trim(), maxExtractedChars) }], method: "ocr_immagine_ita_eng" };
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/healthz") {
    try {
      const metadata = await scannerMetadata();
      return json(res, 200, { ok: true, engine: "clamav", ...metadata, ocr: true, ocrLanguages: ["ita", "eng"] });
    } catch {
      return json(res, 503, { ok: false });
    }
  }

  if (req.method !== "POST" || !["/scan", "/extract"].includes(req.url ?? "")) return json(res, 404, { error: "not_found" });
  const authorization = req.headers.authorization;
  if (!token || typeof authorization !== "string" || !safeEqual(authorization, `Bearer ${token}`)) return json(res, 401, { error: "unauthorized" });
  const isExtract = req.url === "/extract";
  const mediaType = req.headers["x-detected-media-type"];
  const expectedSha = req.headers["x-content-sha256"];
  if (typeof mediaType !== "string" || !allowedTypes.has(mediaType) ||
      typeof expectedSha !== "string" || !/^[a-f0-9]{64}$/.test(expectedSha)) {
    return json(res, 400, { error: "invalid_metadata" });
  }
  const declaredLength = Number(req.headers["content-length"] ?? "0");
  if (declaredLength > maxBytes) return json(res, 413, { error: "file_too_large" });
  if (activeScans >= 2) return json(res, 503, { error: "scanner_busy" });
  activeScans += 1;
  const chunks = [];
  let total = 0;
  try {
    for await (const chunk of req) {
      total += chunk.length;
      if (total > maxBytes) {
        res.writeHead(413, { "cache-control": "no-store" });
        return res.end();
      }
      chunks.push(chunk);
    }
    if (!total) return json(res, 400, { error: "empty_file" });
    const bytes = Buffer.concat(chunks, total);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== expectedSha) return json(res, 422, { error: "checksum_mismatch" });
    const metadata = await scannerMetadata();
    const directory = await mkdtemp(join(tmpdir(), "sanita360-scan-"));
    const file = join(directory, randomUUID());
    try {
      await writeFile(file, bytes, { flag: "wx", mode: 0o600 });
      if (!isExtract) {
        try {
          await execFileAsync("clamdscan", ["--fdpass", "--no-summary", file], { timeout: 45_000, maxBuffer: 4096 });
        } catch (error) {
          if (error?.code === 1) return json(res, 200, { status: "infected", engine: "clamav", ...metadata, sha256 });
          return json(res, 503, { status: "error" });
        }
        return json(res, 200, { status: "clean", engine: "clamav", ...metadata, sha256 });
      }
      const extraction = await extractDocument(bytes, mediaType, directory);
      return json(res, 200, {
        status: "extracted",
        engine: "tesseract",
        method: extraction.method,
        pages: extraction.pages,
        pageCount: extraction.pages.length,
        sha256,
      });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  } catch (error) {
    const reason = error?.message === "page_limit" ? "page_limit" : error?.message === "text_limit" ? "text_limit" : "extraction_failed";
    return json(res, isExtract ? 422 : 503, { status: "error", reason });
  } finally {
    activeScans -= 1;
  }
});

// Crash leftovers are confined to the scanner temporary directory and purged on restart/periodically.
await cleanupStaleScanDirectories();
const tempCleanup = setInterval(() => { void cleanupStaleScanDirectories(); }, 15 * 60 * 1000);
tempCleanup.unref();

server.requestTimeout = 140_000;
server.headersTimeout = 65_000;
server.maxHeadersCount = 32;
server.listen(port, "0.0.0.0");
