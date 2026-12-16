import { z } from "zod";

export const documentEvidenceFindingSchema = z.object({
  claim: z.string().trim().min(1).max(1_000),
  page: z.number().int().min(1).max(20_000),
  excerpt: z.string().trim().min(1).max(2_000),
  confidence: z.enum(["high", "medium", "low"]),
}).strict();

export const documentEvidenceSchema = z.object({
  status: z.enum(["found", "not_found", "insufficient_evidence"]),
  answer: z.string().trim().min(1).max(8_000),
  findings: z.array(documentEvidenceFindingSchema).max(100),
  missingInformation: z.array(z.string().trim().min(1).max(500)).max(50),
  humanReviewRequired: z.literal(true),
}).strict().superRefine((value, context) => {
  if (value.status === "found" && value.findings.length === 0) {
    context.addIssue({
      code: "custom",
      path: ["findings"],
      message: "Ogni informazione dichiarata trovata deve avere almeno un riferimento alla pagina.",
    });
  }
  if (value.status === "not_found" && value.findings.length > 0) {
    context.addIssue({
      code: "custom",
      path: ["findings"],
      message: "Una risposta 'non trovato' non può contenere risultati estratti.",
    });
  }
});

export type DocumentEvidence = z.infer<typeof documentEvidenceSchema>;

/** Validate structured model output before it is shown to a professional. */
export function validateDocumentEvidence(value: unknown): DocumentEvidence {
  return documentEvidenceSchema.parse(value);
}
