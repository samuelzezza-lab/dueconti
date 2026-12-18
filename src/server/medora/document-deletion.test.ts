import { describe, expect, it } from "vitest";
import { collectSafeDocumentObjectKeys, collectSafeQuarantineObjectKeys } from "./document-deletion";

const org = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const doc = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

describe("collectSafeDocumentObjectKeys", () => {
  it("accepts only keys within the exact organization/document prefix", () => {
    expect(collectSafeDocumentObjectKeys({
      organizationId: org, documentId: doc,
      documentObjectKey: org + "/" + doc + "/original.pdf",
      extractedTextKey: org + "/" + doc + "/text.txt",
      versionObjectKeys: [org + "/" + doc + "/patient.txt"],
    })).toHaveLength(3);
  });
  it("rejects cross-tenant keys", () => {
    expect(collectSafeDocumentObjectKeys({
      organizationId: org, documentId: doc,
      documentObjectKey: "cccccccc-cccc-4ccc-8ccc-cccccccccccc/" + doc + "/original.pdf",
      extractedTextKey: null, versionObjectKeys: [],
    })).toBeNull();
  });
  it("accepts only direct quarantine files belonging to the requested document", () => {
    expect(collectSafeQuarantineObjectKeys({
      organizationId: org, documentId: doc,
      entries: [{ name: "temporary-object", id: "storage-object-id" }],
    })).toEqual([org + "/" + doc + "/temporary-object"]);
  });
  it("rejects quarantine folders and unsafe names", () => {
    expect(collectSafeQuarantineObjectKeys({
      organizationId: org, documentId: doc,
      entries: [{ name: "../other", id: "storage-object-id" }],
    })).toBeNull();
    expect(collectSafeQuarantineObjectKeys({
      organizationId: org, documentId: doc,
      entries: [{ name: "nested", id: null }],
    })).toBeNull();
  });
  it("rejects traversal paths", () => {
    expect(collectSafeDocumentObjectKeys({
      organizationId: org, documentId: doc,
      documentObjectKey: org + "/" + doc + "/../other.pdf",
      extractedTextKey: null, versionObjectKeys: [],
    })).toBeNull();
  });
});