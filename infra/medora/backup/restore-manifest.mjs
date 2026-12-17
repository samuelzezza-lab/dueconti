import { createHash } from "node:crypto";
import { lstat, readFile, realpath } from "node:fs/promises";
import { resolve, sep } from "node:path";

export async function validateStorageRestoreManifest(
  manifest,
  storageBackupDir,
  { maxObjects = 10_000, maxObjectBytes = 100 * 1024 * 1024, maxTotalBytes = 5 * 1024 * 1024 * 1024 } = {},
) {
  if (!manifest || !Array.isArray(manifest.buckets) || !Array.isArray(manifest.objects) ||
      manifest.objects.length > maxObjects || !Number.isSafeInteger(manifest.totalBytes) ||
      manifest.totalBytes < 0 || manifest.totalBytes > maxTotalBytes ||
      manifest.objectCount !== manifest.objects.length) {
    throw new Error("Invalid Storage restore manifest");
  }

  const root = resolve(storageBackupDir);
  const realRoot = await realpath(root);
  const rootInfo = await lstat(root);
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
    throw new Error("Storage backup root must be a real directory");
  }
  const bucketNames = new Set();
  for (const bucket of manifest.buckets) {
    const validMimeTypes = bucket?.allowedMimeTypes === null || bucket?.allowedMimeTypes === undefined ||
      (Array.isArray(bucket.allowedMimeTypes) &&
        bucket.allowedMimeTypes.every((item) => typeof item === "string" && item.length <= 255 && !/[\r\n]/.test(item)));
    if (!bucket || typeof bucket.name !== "string" ||
        !/^[a-z0-9](?:[a-z0-9._-]{0,98}[a-z0-9])?$/.test(bucket.name) ||
        typeof bucket.public !== "boolean" ||
        !(bucket.fileSizeLimit === null || bucket.fileSizeLimit === undefined ||
          (Number.isSafeInteger(bucket.fileSizeLimit) && bucket.fileSizeLimit > 0)) ||
        !validMimeTypes || bucketNames.has(bucket.name)) {
      throw new Error("Invalid or duplicate Storage bucket metadata in backup manifest");
    }
    bucketNames.add(bucket.name);
  }

  let totalBytes = 0;
  const seenObjects = new Set();
  for (const object of manifest.objects) {
    if (!object || typeof object.bucket !== "string" || !bucketNames.has(object.bucket) ||
        typeof object.key !== "string" || object.key.length > 1024 ||
        !object.key.split("/").every((part) => part && part !== "." && part !== ".." &&
          !part.includes("\\") && !part.includes("\0")) ||
        !Number.isSafeInteger(object.sizeBytes) || object.sizeBytes < 0 ||
        object.sizeBytes > maxObjectBytes ||
        typeof object.contentType !== "string" || object.contentType.length > 255 ||
        /[\r\n]/.test(object.contentType) ||
        !/^[a-f0-9]{64}$/.test(object.sha256)) {
      throw new Error("Invalid Storage object entry in backup manifest");
    }

    const objectId = object.bucket + "/" + object.key;
    if (seenObjects.has(objectId)) throw new Error("Duplicate Storage object in backup manifest");
    seenObjects.add(objectId);
    totalBytes += object.sizeBytes;
    if (totalBytes > maxTotalBytes) throw new Error("Storage restore exceeds total size limit");

    const localPath = resolve(root, object.bucket, ...object.key.split("/"));
    if (!localPath.startsWith(root + sep)) throw new Error("Storage object path escaped backup directory");

    // Reject symlinks in every path component; a lexically safe path can still
    // escape the backup root through a symlink.
    let cursor = root;
    const parts = [object.bucket, ...object.key.split("/")];
    for (let index = 0; index < parts.length; index += 1) {
      cursor = resolve(cursor, parts[index]);
      const info = await lstat(cursor);
      if (info.isSymbolicLink() ||
          (index < parts.length - 1 && !info.isDirectory()) ||
          (index === parts.length - 1 && !info.isFile())) {
        throw new Error("Storage backup object path contains a symlink or non-file entry");
      }
    }
    const realFile = await realpath(localPath);
    if (!realFile.startsWith(realRoot + sep)) {
      throw new Error("Storage backup object resolved outside backup directory");
    }
    const bytes = await readFile(localPath);
    if (bytes.byteLength !== object.sizeBytes ||
        createHash("sha256").update(bytes).digest("hex") !== object.sha256) {
      throw new Error("Storage backup checksum mismatch during restore preflight");
    }
  }

  if (totalBytes !== manifest.totalBytes) {
    throw new Error("Storage object byte total does not match the backup manifest");
  }
  return bucketNames;
}
