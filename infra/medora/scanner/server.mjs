import { createHash, timingSafeEqual, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { mkdtemp, readdir, stat, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import http from "node:http";

const execFileAsync = promisify(execFile);
const token = process.env.MEDORA_SCANNER_TOKEN ?? "";
const port = Number(process.env.PORT ?? "8080");
const maxBytes = 15 * 1024 * 1024;
let activeScans = 0;
const allowedTypes = new Set([
  "application/pdf", "text/plain", "application/rtf", "image/jpeg",
  "image/png", "image/webp", "image/heic", "image/heif", "image/avif", "image/tiff",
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
  // Probe the local daemon as well as the signature files; a socket alone does
  // not prove that clamd has finished loading its database.
  await execFileAsync("clamdscan", ["--no-summary", "/etc/hostname"], { timeout: 5000, maxBuffer: 1024 });
  return { engineVersion: stdout.trim().slice(0, 100), signatureUpdatedAt: new Date(latest).toISOString() };
}

const server = http.createServer(async (req, res) => {
  if (req.method === "GET" && req.url === "/healthz") {
    const authorization = req.headers.authorization;
    if (!token || typeof authorization !== "string" || !safeEqual(authorization, `Bearer ${token}`)) {
      return json(res, 401, { error: "unauthorized" });
    }
    try {
      const metadata = await scannerMetadata();
      return json(res, 200, { ok: true, engine: "clamav", ...metadata });
    } catch {
      return json(res, 503, { ok: false });
    }
  }
  if (req.method !== "POST" || req.url !== "/scan") return json(res, 404, { error: "not_found" });
  const authorization = req.headers.authorization;
  if (!token || typeof authorization !== "string" || !safeEqual(authorization, `Bearer ${token}`)) return json(res, 401, { error: "unauthorized" });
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
      try {
        await execFileAsync("clamdscan", ["--fdpass", "--no-summary", file], {
          timeout: 45_000, maxBuffer: 4096,
        });
      } catch (error) {
        const code = error?.code;
        if (code === 1) return json(res, 200, {
          status: "infected", engine: "clamav", ...metadata, sha256,
        });
        return json(res, 503, { status: "error" });
      }
      return json(res, 200, { status: "clean", engine: "clamav", ...metadata, sha256 });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  } catch {
    return json(res, 503, { status: "error" });
  } finally {
    activeScans -= 1;
  }
});

server.requestTimeout = 60_000;
server.headersTimeout = 65_000;
server.maxHeadersCount = 32;
server.listen(port, "0.0.0.0");
