import { describe, expect, it } from "vitest";
import { documentProcessingResultSchema } from "../src/server/medora/document-evidence";

describe("Medora document evidence contract", () => {
  it("requires page evidence for every positive finding", () => {
    expect(documentProcessingResultSchema.safeParse({
      status: "found",
      summary: "La data è riportata nel documento.",
      evidence: [{ page: 2, excerpt: "Data visita: 12/12/2026", finding: "Data visita 12/12/2026" }],
      humanReviewRequired: true,
    }).success).toBe(true);
    expect(documentProcessingResultSchema.safeParse({
      status: "found",
      summary: "La data è riportata nel documento.",
      evidence: [],
      humanReviewRequired: true,
    }).success).toBe(false);
  });

  it("represents missing information explicitly without inventing evidence", () => {
    expect(documentProcessingResultSchema.safeParse({
      status: "not_found",
      summary: "Informazione non trovata nel documento.",
      evidence: [],
      humanReviewRequired: true,
    }).success).toBe(true);
  });

  it("never permits automatic approval or extra untrusted output fields", () => {
    const base = {
      status: "needs_review",
      summary: "Da verificare.",
      evidence: [],
      humanReviewRequired: true,
    };
    expect(documentProcessingResultSchema.safeParse({ ...base, humanReviewRequired: false }).success).toBe(false);
    expect(documentProcessingResultSchema.safeParse({ ...base, diagnosis: "invented" }).success).toBe(false);
  });

  it("rejects invalid page numbers and oversized excerpts", () => {
    expect(documentProcessingResultSchema.safeParse({
      status: "found",
      summary: "Dato.",
      evidence: [{ page: 0, excerpt: "x", finding: "Dato" }],
      humanReviewRequired: true,
    }).success).toBe(false);
    expect(documentProcessingResultSchema.safeParse({
      status: "found",
      summary: "Dato.",
      evidence: [{ page: 1, excerpt: "x".repeat(501), finding: "Dato" }],
      humanReviewRequired: true,
    }).success).toBe(false);
  });
});
