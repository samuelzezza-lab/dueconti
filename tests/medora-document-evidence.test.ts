import { describe, expect, it } from "vitest";
import { documentEvidenceSchema, validateDocumentEvidence } from "../src/server/medora/document-evidence";

describe("Medora document evidence", () => {
  it("accepts findings with explicit page references and mandatory review", () => {
    const result = validateDocumentEvidence({
      status: "found",
      answer: "La data indicata è 12 maggio.",
      findings: [{ claim: "Data indicata nel documento", page: 2, excerpt: "12 maggio", confidence: "high" }],
      missingInformation: [],
      humanReviewRequired: true,
    });
    expect(result.findings[0].page).toBe(2);
  });

  it("requires a page reference for every positive finding", () => {
    expect(documentEvidenceSchema.safeParse({
      status: "found",
      answer: "È stata trovata un'informazione.",
      findings: [],
      missingInformation: [],
      humanReviewRequired: true,
    }).success).toBe(false);
  });

  it("supports an explicit not-found answer without fabricated evidence", () => {
    expect(documentEvidenceSchema.safeParse({
      status: "not_found",
      answer: "Informazione non trovata nel documento fornito.",
      findings: [],
      missingInformation: ["La data richiesta non compare nelle pagine esaminate."],
      humanReviewRequired: true,
    }).success).toBe(true);
  });

  it("rejects missing review, invalid pages and unexpected fields", () => {
    const base = {
      status: "found",
      answer: "Dato presente.",
      findings: [{ claim: "Dato", page: 1, excerpt: "Dato", confidence: "high" }],
      missingInformation: [],
      humanReviewRequired: true,
    };
    expect(documentEvidenceSchema.safeParse({ ...base, humanReviewRequired: false }).success).toBe(false);
    expect(documentEvidenceSchema.safeParse({ ...base, findings: [{ ...base.findings[0], page: 0 }] }).success).toBe(false);
    expect(documentEvidenceSchema.safeParse({ ...base, autonomousAction: true }).success).toBe(false);
  });
});
