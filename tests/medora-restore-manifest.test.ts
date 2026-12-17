import { createHash } from "node:crypto";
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
    malformed.manifest.buckets[0].allowedMimeTypes = ["application/pdf\\r\\nX-Injected: yes"];
    await expect(validateStorageRestoreManifest(malformed.manifest, malformed.root)).rejects.toThrow(/bucket metadata/);
  });

  it("rejects inconsistent manifest byte totals", async () => {
    const { root, manifest } = await fixture();
    manifest.totalBytes += 1;
    await expect(validateStorageRestoreManifest(manifest, root)).rejects.toThrow(/byte total/);
  });
});
