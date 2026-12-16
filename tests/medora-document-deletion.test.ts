import { describe, expect, it } from "vitest";
import { buildDocumentDeletionPlan } from "../src/server/medora/document-deletion";

const organizationId = "11111111-1111-4111-8111-111111111111";
const documentId = "22222222-2222-4222-8222-222222222222";
const prefix = `${organizationId}/${documentId}/`;

describe("Sanità360 document deletion plan", () => {
  it("accepts only database-owned keys scoped to the document and deduplicates them", () => {
    const result = buildDocumentDeletionPlan({
      organizationId,
      documentId,
      originalObjectKey: `${prefix}original.pdf`,
      versionObjectKeys: [`${prefix}approved/it.txt`, `${prefix}approved/it.txt`],
    });
    expect(result).toEqual({
      ok: true,
      prefix,
      objectKeys: [`${prefix}original.pdf`, `${prefix}approved/it.txt`],
    });
  });

  it("rejects an original object outside the document prefix", () => {
    expect(buildDocumentDeletionPlan({
      organizationId,
      documentId,
      originalObjectKey: `${organizationId}/another-document/file.pdf`,
      versionObjectKeys: [],
    })).toEqual({ ok: false, reason: "invalid_original_key" });
  });

  it("rejects version keys outside the document prefix", () => {
    expect(buildDocumentDeletionPlan({
      organizationId,
      documentId,
      originalObjectKey: `${prefix}original.pdf`,
      versionObjectKeys: [`${organizationId}/another-document/message.txt`],
    })).toEqual({ ok: false, reason: "invalid_version_key" });
  });

  it("rejects traversal, absolute paths, empty segments and non-string keys", () => {
    for (const unsafeKey of [
      `${prefix}../other/file`,
      `/${prefix}file.pdf`,
      `${prefix}folder//file.pdf`,
      null,
      42,
    ]) {
      expect(buildDocumentDeletionPlan({
        organizationId,
        documentId,
        originalObjectKey: `${prefix}original.pdf`,
        versionObjectKeys: [unsafeKey],
      }).ok).toBe(false);
    }
  });

  it("rejects a deletion plan larger than the bounded Storage batch limit", () => {
    const versionObjectKeys = Array.from({ length: 501 }, (_, index) => `${prefix}version-${index}.txt`);
    expect(buildDocumentDeletionPlan({
      organizationId,
      documentId,
      originalObjectKey: `${prefix}original.pdf`,
      versionObjectKeys,
    })).toEqual({ ok: false, reason: "too_many_objects" });
  });
});
