import { describe, expect, it } from "vitest";
import {
  createAppointmentSchema,
  createDocumentUploadIntentSchema,
  createQrShareSchema,
  createTranslationJobSchema,
} from "../src/server/medora/contracts";

describe("Medora API contracts", () => {
  it("accepts a valid appointment and rejects inverted times", () => {
    const valid = {
      startsAt: "2026-12-16T10:00:00+01:00",
      endsAt: "2026-12-16T10:30:00+01:00",
    };
    expect(createAppointmentSchema.safeParse(valid).success).toBe(true);
    expect(createAppointmentSchema.safeParse({ ...valid, endsAt: valid.startsAt }).success).toBe(false);
  });

  it("rejects patient names and arbitrary fields in appointment payloads", () => {
    const result = createAppointmentSchema.safeParse({
      startsAt: "2026-12-16T10:00:00+01:00",
      endsAt: "2026-12-16T10:30:00+01:00",
      patientName: "Mario Rossi",
      diagnosis: "dato sanitario",
    });
    expect(result.success).toBe(false);
  });

  it("limits upload size and requires a SHA-256 checksum", () => {
    const base = {
      mediaType: "application/pdf",
      byteSize: 1024,
      sha256: "a".repeat(64),
      purpose: "document_review",
    };
    expect(createDocumentUploadIntentSchema.safeParse(base).success).toBe(true);
    expect(createDocumentUploadIntentSchema.safeParse({ ...base, byteSize: 15 * 1024 * 1024 + 1 }).success).toBe(false);
    expect(createDocumentUploadIntentSchema.safeParse({ ...base, sha256: "not-a-hash" }).success).toBe(false);
  });

  it("defaults QR shares to one view and rejects excessive view counts", () => {
    const base = { documentId: "7ec3c7f1-37c1-4c7e-970e-4ac8db71d0d1", expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString() };
    expect(createQrShareSchema.parse(base).maxViews).toBe(1);
    expect(createQrShareSchema.safeParse({ ...base, maxViews: 1000 }).success).toBe(false);
    expect(createQrShareSchema.safeParse({ ...base, expiresAt: new Date(Date.now() - 1000).toISOString() }).success).toBe(false);
    expect(createQrShareSchema.safeParse({ ...base, expiresAt: new Date(Date.now() + 31 * 24 * 60 * 60 * 1000).toISOString() }).success).toBe(false);
  });

  it("requires exactly one translation input and mandatory human review", () => {
    const base = { targetLanguage: "en" };
    expect(createTranslationJobSchema.parse({ ...base, text: "Patient instructions" }).humanReviewRequired).toBe(true);
    expect(createTranslationJobSchema.safeParse({ ...base, text: "x", documentId: "7ec3c7f1-37c1-4c7e-970e-4ac8db71d0d1" }).success).toBe(false);
    expect(createTranslationJobSchema.safeParse({ ...base, text: "x", humanReviewRequired: false }).success).toBe(false);
  });
});
