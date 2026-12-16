import { createHash, timingSafeEqual, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import http from "node:http";

const execFileAsync = promisify(execFile);
const token = process.env.MEDORA_OCR_TOKEN ?? "";
if (token.length < 32) {
  process.stderr.write("MEDORA_OCR_TOKEN must contain at least 32 characters\\n");
  process.exit(1);
}
const port = Number(process.env.PORT ?? "8081");
const maxBytes = 15 * 1024 * 1024;
const maxPages = 5;
const maxTextChars = 28_000;
const maxConcurrentJobs = 1;
let activeJobs = 0;
const allowedTypes = new Set([
  "application/pdf", "application/rtf", "text/plain", "image/jpeg", "image/png",
  "image/webp", "image/heic", "image/heif", "image/avif", "image/tiff",
]);
const json = (res, status, value) => {
  res.writeHead(status, { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" });
  res.end(JSON.stringify(value));
};
const safeEqual = (a, b) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};
async function run(command, args, timeout = 20_000, maxBuffer = 2 * 1024 * 1024) {
  return execFileAsync(command, args, { timeout, maxBuffer, windowsHide: true });
}
async function toolMetadata() {
  const [{ stdout: tesseractVersion }, { stdout: languageOutput }] = await Promise.all([
    run("tesseract", ["--version"], 5_000, 2048),
    run("tesseract", ["--list-langs"], 5_000, 2048),
  ]);
  const languages = languageOutput.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  if (!languages.includes("ita") || !languages.includes("eng")) throw new Error("ocr_languages_missing");
  return { engineVersion: tesseractVersion.split(/\r?\n/)[0].trim().slice(0, 100), languages: ["ita", "eng"] };
}
function assertTextLimit(pages) {
  const total = pages.reduce((sum, page) => sum + page.text.length, 0);
  if (total > maxTextChars) throw new Error("text_too_large");
  return total;
}
async function recognizeImage(inputPath, mediaType, directory) {
  let imagePath = inputPath;
  if (mediaType === "image/webp") {
    imagePath = join(directory, "converted.png");
    await run("dwebp", [inputPath, "-o", imagePath], 15_000, 2048);
  } else if (["image/heic", "image/heif", "image/avif"].includes(mediaType)) {
    imagePath = join(directory, "converted.png");
    await run("heif-convert", [inputPath, imagePath], 15_000, 2048);
  }
  const { stdout } = await run("tesseract", [imagePath, "stdout", "-l", "ita+eng", "--psm", "3"], 5_000, 1024 * 1024);
  return stdout.trim();
}
async function extractPdf(inputPath, directory) {
  const { stdout: info } = await run("pdfinfo", [inputPath], 5_000, 16 * 1024);
  const pageMatch = info.match(/^Pages:\s+(\d+)$/m);
  const pageCount = pageMatch ? Number(pageMatch[1]) : 0;
  if (!Number.isInteger(pageCount) || pageCount < 1) throw new Error("invalid_pdf");
  if (pageCount > maxPages) throw new Error("too_many_pages");

  const { stdout: extracted } = await run("pdftotext", ["-layout", "-enc", "UTF-8", inputPath, "-"], 6_000, 2 * 1024 * 1024);
  const textPages = extracted.split("\f");
  const pages = [];
  for (let page = 1; page <= pageCount; page += 1) {
    let text = (textPages[page - 1] ?? "").trim();
    if (text.length < 20) {
      const prefix = join(directory, `page-${page}`);
      await run("pdftoppm", [
        "-f", String(page), "-l", String(page), "-r", "120",
        "-scale-to", "1500", "-png", "-singlefile", inputPath, prefix,
      ], 3_000, 2048);
      text = await recognizeImage(`${prefix}.png`, "image/png", directory);
    }
    pages.push({ page, text });
    assertTextLimit(pages);
  }
  return pages;
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/healthz") {
    try {
      const authorization = req.headers.authorization;
      if (!token || typeof authorization !== "string" || !safeEqual(authorization, `Bearer ${token}`)) return json(res, 401, { error: "unauthorized" });
      const metadata = await toolMetadata();
      return json(res, 200, { ok: true, engine: "tesseract", ...metadata });
    } catch {
      return json(res, 503, { ok: false });
    }
  }
  if (req.method !== "POST" || req.url !== "/extract") return json(res, 404, { error: "not_found" });
  const authorization = req.headers.authorization;
  if (!token || typeof authorization !== "string" || !safeEqual(authorization, `Bearer ${token}`)) {
    return json(res, 401, { error: "unauthorized" });
  }
  const mediaType = req.headers["x-detected-media-type"];
  const expectedSha = req.headers["x-content-sha256"];
  if (typeof mediaType !== "string" || !allowedTypes.has(mediaType) ||
      typeof expectedSha !== "string" || !/^[a-f0-9]{64}$/.test(expectedSha)) {
    return json(res, 400, { error: "invalid_metadata" });
  }
  const declaredLength = Number(req.headers["content-length"] ?? "0");
  if (declaredLength > maxBytes) return json(res, 413, { error: "file_too_large" });
  if (activeJobs >= maxConcurrentJobs) return json(res, 503, { error: "ocr_busy" });
  activeJobs += 1;
  let directory;
  try {
    const chunks = [];
    let total = 0;
    for await (const chunk of req) {
      total += chunk.length;
      if (total > maxBytes) return json(res, 413, { error: "file_too_large" });
      chunks.push(chunk);
    }
    if (!total) return json(res, 400, { error: "empty_file" });
    const bytes = Buffer.concat(chunks, total);
    const sha256 = createHash("sha256").update(bytes).digest("hex");
    if (sha256 !== expectedSha) return json(res, 422, { error: "checksum_mismatch" });
    const metadata = await toolMetadata();
    directory = await mkdtemp(join(tmpdir(), "sanita360-ocr-"));
    const inputPath = join(directory, randomUUID());
    await writeFile(inputPath, bytes, { flag: "wx", mode: 0o600 });

    let pages;
    if (mediaType === "application/pdf") {
      pages = await extractPdf(inputPath, directory);
    } else if (mediaType === "text/plain") {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes).replace(/\u0000/g, "").trim();
      pages = [{ page: 1, text }];
    } else if (mediaType === "application/rtf") {
      const { stdout } = await run("unrtf", ["--text", inputPath], 8_000, 1024 * 1024);
      pages = [{ page: 1, text: stdout.trim() }];
    } else {
      const text = await recognizeImage(inputPath, mediaType, directory);
      pages = [{ page: 1, text }];
    }
    const totalChars = assertTextLimit(pages);
    return json(res, 200, {
      status: "ok",
      engine: "tesseract",
      engineVersion: metadata.engineVersion,
      languages: metadata.languages,
      sha256,
      pages,
      totalChars,
      humanReviewRequired: true,
    });
  } catch (error) {
    if (error?.message === "too_many_pages") return json(res, 413, { error: "too_many_pages" });
    if (error?.message === "text_too_large") return json(res, 413, { error: "text_too_large" });
    if (error?.message === "invalid_pdf") return json(res, 415, { error: "invalid_pdf" });
    return json(res, 503, { error: "ocr_failed" });
  } finally {
    if (directory) await rm(directory, { recursive: true, force: true }).catch(() => undefined);
    activeJobs -= 1;
  }
});

server.requestTimeout = 60_000;
server.headersTimeout = 65_000;
server.maxHeadersCount = 32;
server.listen(port, "0.0.0.0");
