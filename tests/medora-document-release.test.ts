import { describe, expect, it } from "vitest";
import { isMedoraDocumentProcessingApproved } from "../src/server/medora/document-release";

describe("Sanità360 document processing release gate", () => {
  it("stays closed when the approval flag is absent or not exactly true", () => {
    expect(isMedoraDocumentProcessingApproved({})).toBe(false);
    expect(isMedoraDocumentProcessingApproved({ MEDORA_DOCUMENT_PROCESSING_APPROVED: "false" })).toBe(false);
    expect(isMedoraDocumentProcessingApproved({ MEDORA_DOCUMENT_PROCESSING_APPROVED: "TRUE" })).toBe(false);
  });

  it("opens only after an explicit server-side approval", () => {
    expect(isMedoraDocumentProcessingApproved({ MEDORA_DOCUMENT_PROCESSING_APPROVED: "true" })).toBe(true);
  });
});
