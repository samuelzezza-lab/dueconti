import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { lstat, mkdir, writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";

const baseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const outputRoot = resolve(process.env.STORAGE_BACKUP_DIR ?? "");
const maxObjectBytes = 100 * 1024 * 1024;
const maxTotalBytes = 5 * 1024 * 1024 * 1024;
const maxObjects = 10_000;
const pageSize = 100;

if (!baseUrl || !serviceKey || !process.env.STORAGE_BACKUP_DIR) {
  throw new Error("SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and STORAGE_BACKUP_DIR are required");
}
const origin = new URL(baseUrl);
if (origin.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(origin.hostname)) {
  throw new Error("Supabase endpoint must use HTTPS");
}
await mkdir(outputRoot, { recursive: true });
const outputRootInfo = await lstat(outputRoot);
if (!outputRootInfo.isDirectory() || outputRootInfo.isSymbolicLink()) {
  throw new Error("Storage backup root must be a real directory");
}

async function ensureSafeExportParent(target) {
  let current = outputRoot;
  const parentParts = target.slice(outputRoot.length + 1).split(sep).slice(0, -1);
  for (const part of parentParts) {
    current = resolve(current, part);
    try {
      await mkdir(current, { mode: 0o700 });
    } catch (error) {
      if (error?.code !== "EEXIST") throw error;
    }
    const info = await lstat(current);
    if (info.isSymbolicLink() || !info.isDirectory()) {
      throw new Error("Storage export path contains a symlink or non-directory entry");
    }
  }
}

async function request(url, init = {}) {
  const response = await fetch(url, {
    ...init,
    redirect: "error",
    signal: AbortSignal.timeout(60_000),
    headers: {
      apikey: serviceKey,
      Authorization: "Bearer " + serviceKey,
      ...(init.headers ?? {}),
    },
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error("Supabase Storage API returned HTTP " + response.status);
  }
  return response;
}

function safeObjectPath(bucket, key) {
  const parts = [bucket, ...key.split("/")];
  if (parts.some((part) => !part || part === "." || part === ".." || part.includes("\\") || part.includes("\0"))) {
    throw new Error("Unsafe Storage object key rejected");
  }
  const target = resolve(outputRoot, ...parts);
  if (!target.startsWith(outputRoot + sep)) throw new Error("Storage object path escaped backup directory");
  return target;
}

const manifest = [];
let totalBytes = 0;

async function exportFolder(bucket, prefix = "") {
  let offset = 0;
  while (true) {
    const listUrl = new URL("/storage/v1/object/list/" + encodeURIComponent(bucket), origin);
    const listResponse = await request(listUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prefix,
        limit: pageSize,
        offset,
        sortBy: { column: "name", order: "asc" },
      }),
    });
    const entries = await listResponse.json();
    if (!Array.isArray(entries)) throw new Error("Invalid Storage listing response");

    for (const entry of entries) {
      if (!entry || typeof entry.name !== "string" || entry.name.includes("/") ||
          entry.name === "." || entry.name === "..") {
        throw new Error("Invalid Storage object listing entry");
      }
      const key = prefix ? prefix + "/" + entry.name : entry.name;
      if (entry.id === null && !entry.metadata) {
        await exportFolder(bucket, key);
        continue;
      }

      if (manifest.length >= maxObjects) throw new Error("Storage export exceeds 10,000 object limit");
      const target = safeObjectPath(bucket, key);
      await ensureSafeExportParent(target);
      const objectPath = [bucket, ...key.split("/")].map(encodeURIComponent).join("/");
      const downloadUrl = new URL("/storage/v1/object/authenticated/" + objectPath, origin);
      const response = await request(downloadUrl);
      if (!response.body) throw new Error("Storage object has no response body");

      const digest = createHash("sha256");
      let objectBytes = 0;
      const meter = new Transform({
        transform(chunk, _encoding, callback) {
          objectBytes += chunk.length;
          if (objectBytes > maxObjectBytes) {
            callback(new Error("Storage object exceeds 100 MB export limit"));
            return;
          }
          if (totalBytes + objectBytes > maxTotalBytes) {
            callback(new Error("Storage export exceeds 5 GB total limit"));
            return;
          }
          digest.update(chunk);
          callback(null, chunk);
        },
      });
      await pipeline(Readable.fromWeb(response.body), meter, createWriteStream(target, { flags: "wx", mode: 0o600 }));
      totalBytes += objectBytes;
      manifest.push({
        bucket,
        key,
        sizeBytes: objectBytes,
        contentType: entry.metadata?.mimetype ?? "application/octet-stream",
        sha256: digest.digest("hex"),
      });
    }

    if (entries.length < pageSize) break;
    offset += entries.length;
  }
}

const bucketResponse = await request(new URL("/storage/v1/bucket", origin));
const buckets = await bucketResponse.json();
if (!Array.isArray(buckets)) throw new Error("Invalid Storage bucket listing response");

for (const bucket of buckets) {
  if (!bucket || typeof bucket.name !== "string") throw new Error("Invalid Storage bucket metadata");
  await exportFolder(bucket.name);
}

await writeFile(
  resolve(outputRoot, "storage-manifest.json"),
  JSON.stringify({
    exportedAt: new Date().toISOString(),
    projectRef: origin.hostname.split(".")[0],
    objectCount: manifest.length,
    totalBytes,
    buckets: buckets.map((bucket) => ({
      name: bucket.name,
      public: bucket.public === true,
      fileSizeLimit: bucket.file_size_limit ?? null,
      allowedMimeTypes: bucket.allowed_mime_types ?? null,
    })),
    objects: manifest,
  }, null, 2),
  { mode: 0o600, flag: "wx" },
);

process.stdout.write("Storage export completed: " + manifest.length + " objects, " + totalBytes + " bytes.\n");
