import { describe, expect, it, vi } from "vitest";
import { cleanupMedoraUploadArtifacts } from "./document-upload-lifecycle";

describe("cleanupMedoraUploadArtifacts", () => {
  it("removes quarantine before private objects", async () => {
    const order: string[] = [];
    const result = await cleanupMedoraUploadArtifacts({
      quarantineKeys: ["org/doc/quarantine"],
      privateKeys: ["org/doc/original", "org/doc/text"],
      remove: async (bucket, keys) => { order.push(bucket + ":" + keys.join(",")); return true; },
    });
    expect(result).toBe(true);
    expect(order).toEqual([
      "sanita360-document-quarantine:org/doc/quarantine",
      "sanita360-private-documents:org/doc/original,org/doc/text",
    ]);
  });

  it("attempts every cleanup stage and reports partial failure", async () => {
    const remove = vi.fn(async (bucket: string) => bucket !== "sanita360-document-quarantine");
    const result = await cleanupMedoraUploadArtifacts({
      quarantineKeys: ["org/doc/quarantine"],
      privateKeys: ["org/doc/original"],
      remove,
    });
    expect(result).toBe(false);
    expect(remove).toHaveBeenCalledTimes(2);
  });

  it("catches storage exceptions and allows idempotent empty cleanup", async () => {
    const failed = await cleanupMedoraUploadArtifacts({
      privateKeys: ["org/doc/original"],
      remove: async () => { throw new Error("storage unavailable"); },
    });
    const empty = await cleanupMedoraUploadArtifacts({ remove: async () => true });
    expect(failed).toBe(false);
    expect(empty).toBe(true);
  });
});
