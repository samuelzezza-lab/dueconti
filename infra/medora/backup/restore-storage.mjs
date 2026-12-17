import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";

const baseUrl = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const storageBackupDir = resolve(process.env.STORAGE_BACKUP_DIR ?? "");
const manifestPath = resolve(process.env.STORAGE_BACKUP_MANIFEST ?? storageBackupDir + "/storage-manifest.json");
const expectedSourceProjectRef = process.env.EXPECTED_SOURCE_PROJECT_REF;

if (!baseUrl || !serviceKey || !process.env.STORAGE_BACKUP_DIR || process.env.RESTORE_CONFIRM !== "YES" ||
    !/^[a-z0-9]{20}$/.test(expectedSourceProjectRef ?? "")) {
  throw new Error("Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, STORAGE_BACKUP_DIR and RESTORE_CONFIRM=YES");
}
const origin = new URL(baseUrl);
if (origin.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(origin.hostname)) {
  throw new Error("Supabase endpoint must use HTTPS");
}

const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const maxObjectBytes = 100 * 1024 * 1024;
const maxTotalBytes = 5 * 1024 * 1024 * 1024;
const maxObjects = 10_000;
const targetProjectRef = origin.hostname.split(".")[0];
if (!manifest || !/^[a-z0-9]{20}$/.test(manifest.projectRef ?? "") ||
    targetProjectRef === manifest.projectRef || manifest.projectRef !== expectedSourceProjectRef ||
    !Array.isArray(manifest.buckets) || !Array.isArray(manifest.objects) ||
    manifest.objects.length > maxObjects || !Number.isSafeInteger(manifest.totalBytes) ||
    manifest.totalBytes < 0 || manifest.totalBytes > maxTotalBytes ||
    manifest.objectCount !== manifest.objects.length) {
  throw new Error("Invalid manifest or restore target matches the source project");
}

// Validate the complete manifest and every local object before making any
// change to the destination project. A late malformed entry must not leave a
// partially-created set of buckets or partially-restored patient files.
const bucketNames = new Set();
for (const bucket of manifest.buckets) {
  if (!bucket || typeof bucket.name !== "string" ||
      !/^[a-z0-9](?:[a-z0-9._-]{0,98}[a-z0-9])?$/.test(bucket.name) ||
      typeof bucket.public !== "boolean" ||
      !(bucket.fileSizeLimit === null || bucket.fileSizeLimit === undefined ||
        (Number.isSafeInteger(bucket.fileSizeLimit) && bucket.fileSizeLimit > 0)) ||
      !(bucket.allowedMimeTypes === null || bucket.allowedMimeTypes === undefined ||
        (Array.isArray(bucket.allowedMimeTypes) &&
          bucket.allowedMimeTypes.every((item) => typeof item === "string" && item.length <= 255 && !/[\\r\\n]/.test(item))))) {
    throw new Error("Invalid Storage bucket metadata in backup manifest");
  }
  if (bucketNames.has(bucket.name)) throw new Error("Duplicate Storage bucket name in backup manifest");
  bucketNames.add(bucket.name);
}

let preflightBytes = 0;
const preflightObjects = new Set();
for (const object of manifest.objects) {
  if (!object || typeof object.bucket !== "string" || !bucketNames.has(object.bucket) ||
      typeof object.key !== "string" || object.key.length > 1024 ||
      !object.key.split("/").every((part) => part && part !== "." && part !== ".." &&
        !part.includes("\\\\") && !part.includes("\\0")) ||
      !Number.isSafeInteger(object.sizeBytes) || object.sizeBytes < 0 ||
      object.sizeBytes > maxObjectBytes ||
      typeof object.contentType !== "string" || object.contentType.length > 255 ||
      /[\\r\\n]/.test(object.contentType) ||
      !/^[a-f0-9]{64}$/.test(object.sha256)) {
    throw new Error("Invalid Storage object entry in backup manifest");
  }
  const objectId = object.bucket + "/" + object.key;
  if (preflightObjects.has(objectId)) throw new Error("Duplicate Storage object in backup manifest");
  preflightObjects.add(objectId);
  preflightBytes += object.sizeBytes;
  if (preflightBytes > maxTotalBytes) throw new Error("Storage restore exceeds 5 GB total limit");

  const localPath = resolve(storageBackupDir, object.bucket, ...object.key.split("/"));
  if (!localPath.startsWith(storageBackupDir + sep)) throw new Error("Storage object path escaped backup directory");
  const localBytes = await readFile(localPath);
  if (localBytes.byteLength !== object.sizeBytes ||
      createHash("sha256").update(localBytes).digest("hex") !== object.sha256) {
    throw new Error("Storage backup checksum mismatch during restore preflight");
  }
}
if (preflightBytes !== manifest.totalBytes) {
  throw new Error("Storage object byte total does not match the backup manifest");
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
  return response;
}

const existingResponse = await request(new URL("/storage/v1/bucket", origin));
if (!existingResponse.ok) throw new Error("Unable to inspect destination Storage buckets");
const existingBuckets = await existingResponse.json();
if (!Array.isArray(existingBuckets)) throw new Error("Invalid destination bucket listing");
const manifestBucketNames = new Set(manifest.buckets.map((bucket) => bucket?.name).filter((name) => typeof name === "string"));
if (manifestBucketNames.size !== manifest.buckets.length) {
  throw new Error("Backup manifest contains duplicate or invalid bucket names");
}
const bucketMap = new Map(existingBuckets.map((bucket) => [bucket.name, bucket]));
for (const existingBucket of existingBuckets) {
  if (!manifestBucketNames.has(existingBucket.name)) {
    throw new Error("Destination contains a Storage bucket not present in the backup manifest");
  }
  const listUrl = new URL("/storage/v1/object/list/" + encodeURIComponent(existingBucket.name), origin);
  const listResponse = await request(listUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prefix: "", limit: 1, offset: 0 }),
  });
  if (!listResponse.ok) {
    await listResponse.body?.cancel();
    throw new Error("Unable to verify that destination Storage buckets are empty");
  }
  const existingObjects = await listResponse.json();
  if (!Array.isArray(existingObjects) || existingObjects.length > 0) {
    throw new Error("Destination Storage bucket is not empty: " + existingBucket.name);
  }
}

const expectedBucketNames = new Set(
  manifest.buckets.map((bucket) => bucket?.name).filter((name) => typeof name === "string"),
);
if (expectedBucketNames.size !== manifest.buckets.length) {
  throw new Error("Duplicate or invalid bucket names in backup manifest");
}

for (const bucket of manifest.buckets) {
  if (!bucket || typeof bucket.name !== "string" || typeof bucket.public !== "boolean") {
    throw new Error("Invalid bucket metadata in backup manifest");
  }
  const existing = bucketMap.get(bucket.name);
  if (!existing) {
    const createResponse = await request(new URL("/storage/v1/bucket", origin), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: bucket.name,
        name: bucket.name,
        public: bucket.public,
        file_size_limit: bucket.fileSizeLimit,
        allowed_mime_types: bucket.allowedMimeTypes,
      }),
    });
    if (!createResponse.ok) throw new Error("Unable to create destination Storage bucket");
  } else if (existing.public !== bucket.public) {
    throw new Error("Destination bucket privacy does not match the backup manifest");
  }
}

function safeObjectPath(bucket, key) {
  const parts = [bucket, ...key.split("/")];
  if (parts.some((part) => !part || part === "." || part === ".." || part.includes("\\") || part.includes("\0"))) {
    throw new Error("Unsafe Storage object key rejected");
  }
  const target = resolve(storageBackupDir, ...parts);
  if (!target.startsWith(storageBackupDir + sep)) throw new Error("Storage object path escaped backup directory");
  return target;
}

let restoredObjects = 0;
let restoredBytes = 0;
const seenObjects = new Set();
for (const object of manifest.objects) {
  if (!object || typeof object.bucket !== "string" || !expectedBucketNames.has(object.bucket) ||
      typeof object.key !== "string" || !Number.isInteger(object.sizeBytes) ||
      object.sizeBytes < 0 || object.sizeBytes > maxObjectBytes ||
      !object.key.split("/").every((part) => part && part !== "." && part !== ".." && !part.includes("\\") && !part.includes("\0")) ||
      seenObjects.has(object.bucket + "/" + object.key) ||
      typeof object.contentType !== "string" || object.contentType.length > 255 ||
      /[\r\n]/.test(object.contentType) || !/^[a-f0-9]{64}$/.test(object.sha256)) {
    throw new Error("Invalid Storage object entry in backup manifest");
  }
  seenObjects.add(object.bucket + "/" + object.key);
  if (restoredBytes + object.sizeBytes > maxTotalBytes) {
    throw new Error("Storage restore exceeds 5 GB total limit");
  }
  const filePath = safeObjectPath(object.bucket, object.key);
  const bytes = await readFile(filePath);
  if (bytes.byteLength !== object.sizeBytes ||
      createHash("sha256").update(bytes).digest("hex") !== object.sha256) {
    throw new Error("Storage backup checksum mismatch");
  }

  const encodedPath = [object.bucket, ...object.key.split("/")].map(encodeURIComponent).join("/");
  const uploadUrl = new URL("/storage/v1/object/" + encodedPath, origin);
  const response = await request(uploadUrl, {
    method: "POST",
    headers: {
      "Content-Type": object.contentType || "application/octet-stream",
      "Cache-Control": "0",
      "x-upsert": "true",
    },
    body: bytes,
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error("Storage object restore failed with HTTP " + response.status);
  }
  await response.body?.cancel();
  restoredObjects += 1;
  restoredBytes += bytes.byteLength;
}

if (restoredObjects !== manifest.objectCount || restoredBytes !== manifest.totalBytes) {
  throw new Error("Restored Storage totals do not match the backup manifest");
}
process.stdout.write("Storage restore completed: " + restoredObjects + " objects, " + restoredBytes + " bytes.\n");
