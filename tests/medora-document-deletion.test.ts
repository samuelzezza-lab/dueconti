import { describe, expect, it } from "vitest";
import { collectSafeDocumentObjectKeys } from "../src/server/medora/document-deletion";

describe("Sanità360 document deletion object safety", () => {
  const base = {
    organizationId: "org-1",
    documentId: "doc-1",
    documentObjectKey: "org-1/doc-1/original",
    extractedTextKey: "org-1/doc-1/extracted.txt",
    versionObjectKeys: ["org-1/doc-1/version-1.txt", "org-1/doc-1/version-1.txt"],
  };

  it("returns unique objects belonging to the exact tenant and document", () => {
    expect(collectSafeDocumentObjectKeys(base)).toEqual([
      "org-1/doc-1/original",
      "org-1/doc-1/extracted.txt",
      "org-1/doc-1/version-1.txt",
    ]);
  });

  it("rejects cross-tenant and cross-document keys", () => {
    expect(collectSafeDocumentObjectKeys({ ...base, documentObjectKey: "org-2/doc-1/file" })).toBeNull();
    expect(collectSafeDocumentObjectKeys({ ...base, extractedTextKey: "org-1/doc-2/file.txt" })).toBeNull();
  });

  it("rejects path traversal and malformed keys", () => {
    expect(collectSafeDocumentObjectKeys({ ...base, versionObjectKeys: ["org-1/doc-1/../other"] })).toBeNull();
    expect(collectSafeDocumentObjectKeys({ ...base, versionObjectKeys: ["org-1/doc-1\\escape"] })).toBeNull();
    expect(collectSafeDocumentObjectKeys({ ...base, versionObjectKeys: [""] })).toBeNull();
  });

  it("rejects unexpectedly large deletion batches", () => {
    expect(collectSafeDocumentObjectKeys({
      ...base,
      versionObjectKeys: Array.from({ length: 501 }, (_, i) => `org-1/doc-1/version-${i}`),
    })).toBeNull();
  });

  it("accepts the maximum bounded deletion batch and rejects the next object", () => {
    const atLimit = collectSafeDocumentObjectKeys({
      ...base,
      versionObjectKeys: Array.from({ length: 499 }, (_, i) => `org-1/doc-1/version-${i}`),
    });
    expect(atLimit).toHaveLength(502);
    expect(collectSafeDocumentObjectKeys({
      ...base,
      versionObjectKeys: Array.from({ length: 500 }, (_, i) => `org-1/doc-1/version-${i}`),
    })).toBeNull();
  });

});
