import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { validateStorageRestoreManifest } from "../infra/medora/backup/restore-manifest.mjs";

describe("Sanità360 Storage restore preflight", () => {
  const roots: string[] = [];

  async function fixture() {
    const root = await mkdtemp(join(tmpdir(), "sanita360-restore-test-"));
    roots.push(root);
    const bytes = Buffer.from("synthetic document content");
    await mkdir(join(root, "patient-documents"), { recursive: true });
    await writeFile(join(root, "patient-documents", "sample.pdf"), bytes);
    const manifest = {
      objectCount: 1,
      totalBytes: bytes.length,
      buckets: [{ name: "patient-documents", public: false, fileSizeLimit: null, allowedMimeTypes: ["application/pdf"] }],
      objects: [{
        bucket: "patient-documents",
        key: "sample.pdf",
        sizeBytes: bytes.length,
        contentType: "application/pdf",
        sha256: createHash("sha256").update(bytes).digest("hex"),
      }],
    };
    return { root, manifest };
  }

  afterEach(async () => {
    await Promise.all(roots.splice(0).map((path) => rm(path, { recursive: true, force: true })));
  });

  it("accepts a complete manifest with matching local checksums", async () => {
    const { root, manifest } = await fixture();
    const buckets = await validateStorageRestoreManifest(manifest, root);
    expect([...buckets]).toEqual(["patient-documents"]);
  });

  it("rejects a late corrupt object before any destination operation", async () => {
    const { root, manifest } = await fixture();
    await writeFile(join(root, "patient-documents", "later.pdf"), Buffer.from("synthetic document content"));
    manifest.objects.push({ ...manifest.objects[0], key: "later.pdf", sha256: "0".repeat(64) });
    manifest.objectCount = 2;
    manifest.totalBytes *= 2;
    await expect(validateStorageRestoreManifest(manifest, root)).rejects.toThrow(/checksum mismatch/);
  });

  it("rejects path traversal and duplicate object entries", async () => {
    const { root, manifest } = await fixture();
    manifest.objects[0].key = "../outside.pdf";
    await expect(validateStorageRestoreManifest(manifest, root)).rejects.toThrow(/Invalid Storage object/);

    const valid = await fixture();
    valid.manifest.objects.push({ ...valid.manifest.objects[0] });
    valid.manifest.objectCount = 2;
    valid.manifest.totalBytes *= 2;
    await expect(validateStorageRestoreManifest(valid.manifest, valid.root)).rejects.toThrow(/Duplicate Storage object/);
  });

  it("rejects symlinked backup objects that escape the backup directory", async () => {
    const { root, manifest } = await fixture();
    const outside = await mkdtemp(join(tmpdir(), "sanita360-restore-outside-"));
    roots.push(outside);
    const outsideFile = join(outside, "outside.pdf");
    await writeFile(outsideFile, Buffer.from("synthetic document content"));
    await symlink(outsideFile, join(root, "patient-documents", "linked.pdf"));
    manifest.objects[0].key = "linked.pdf";
    await expect(validateStorageRestoreManifest(manifest, root)).rejects.toThrow(/symlink/);
  });

  it("rejects missing objects and malformed bucket metadata", async () => {
    const missing = await fixture();
    await rm(join(missing.root, "patient-documents", "sample.pdf"));
    await expect(validateStorageRestoreManifest(missing.manifest, missing.root)).rejects.toThrow();

    const malformed = await fixture();
    malformed.manifest.buckets[0].allowedMimeTypes = ["application/pdf\r\nX-Injected: yes"];
    await expect(validateStorageRestoreManifest(malformed.manifest, malformed.root)).rejects.toThrow(/bucket metadata/);
  });

  it("fails before making any destination request when a later object checksum is corrupt", async () => {
    const { root, manifest } = await fixture();
    manifest.objects[0].sha256 = "0".repeat(64);
    await writeFile(join(root, "storage-manifest.json"), JSON.stringify({
      projectRef: "aaaaaaaaaaaaaaaaaaaa",
      ...manifest,
    }));

    let requestCount = 0;
    const server = createServer((_request, response) => {
      requestCount += 1;
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end("[]");
    });
    server.listen(0, "127.0.0.1");
    await new Promise<void>((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Mock Storage server did not bind a TCP port");

    try {
      const result = await new Promise<{ code: number | null; stderr: string }>((resolve, reject) => {
        const child = spawn(process.execPath, ["infra/medora/backup/restore-storage.mjs"], {
          cwd: process.cwd(),
          env: {
            ...process.env,
            SUPABASE_URL: `http://127.0.0.1:${address.port}`,
            SUPABASE_SERVICE_ROLE_KEY: "synthetic-service-role-key",
            STORAGE_BACKUP_DIR: root,
            EXPECTED_SOURCE_PROJECT_REF: "aaaaaaaaaaaaaaaaaaaa",
            RESTORE_CONFIRM: "YES",
          },
          stdio: ["ignore", "ignore", "pipe"],
        });
        let stderr = "";
        child.stderr.setEncoding("utf8");
        child.stderr.on("data", (chunk: string) => { stderr += chunk; });
        child.once("error", reject);
        child.once("close", (code) => resolve({ code, stderr }));
      });

      expect(result.code).not.toBe(0);
      expect(result.stderr).toMatch(/checksum mismatch/i);
      expect(requestCount).toBe(0);
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    }
  });

  it("rejects symlinked export directories before downloading Storage objects", async () => {
    const root = await mkdtemp(join(tmpdir(), "sanita360-export-test-"));
    roots.push(root);
    const outside = await mkdtemp(join(tmpdir(), "sanita360-export-outside-"));
    roots.push(outside);
    await symlink(outside, join(root, "patient-documents"));

    let downloadRequests = 0;
    const server = createServer((request, response) => {
      response.setHeader("Content-Type", "application/json");
      if (request.method === "GET" && request.url === "/storage/v1/bucket") {
        response.writeHead(200);
        response.end(JSON.stringify([{
          name: "patient-documents",
          public: false,
          file_size_limit: null,
          allowed_mime_types: ["application/pdf"],
        }]));
      } else if (request.method === "POST" && request.url === "/storage/v1/object/list/patient-documents") {
        response.writeHead(200);
        response.end(JSON.stringify([{
          name: "sample.pdf",
          id: "synthetic-object-id",
          metadata: { mimetype: "application/pdf" },
        }]));
      } else if (request.method === "GET" && request.url?.startsWith("/storage/v1/object/authenticated/")) {
        downloadRequests += 1;
        response.writeHead(200);
        response.end("synthetic document content");
      } else {
        response.writeHead(404);
        response.end("{}");
      }
    });
    server.listen(0, "127.0.0.1");
    await new Promise<void>((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Mock Storage server did not bind a TCP port");

    try {
      const result = await new Promise<{ code: number | null; stderr: string }>((resolve, reject) => {
        const child = spawn(process.execPath, ["infra/medora/backup/export-storage.mjs"], {
          cwd: process.cwd(),
          env: {
            ...process.env,
            SUPABASE_URL: `http://127.0.0.1:${address.port}`,
            SUPABASE_SERVICE_ROLE_KEY: "synthetic-service-role-key",
            STORAGE_BACKUP_DIR: root,
          },
          stdio: ["ignore", "ignore", "pipe"],
        });
        let stderr = "";
        child.stderr.setEncoding("utf8");
        child.stderr.on("data", (chunk: string) => { stderr += chunk; });
        child.once("error", reject);
        child.once("close", (code) => resolve({ code, stderr }));
      });

      expect(result.code).not.toBe(0);
      expect(result.stderr).toMatch(/symlink/i);
      expect(downloadRequests).toBe(0);
    } finally {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    }
  });

  it("rejects inconsistent manifest byte totals", async () => {
    const { root, manifest } = await fixture();
    manifest.totalBytes += 1;
    await expect(validateStorageRestoreManifest(manifest, root)).rejects.toThrow(/byte total/);
  });
});
