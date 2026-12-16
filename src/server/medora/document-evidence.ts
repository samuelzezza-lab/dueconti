import { z } from "zod";

/**
 * Strict shape for a future document-AI result.
 * This validates structure only; it does not prove that a citation is correct.
 * The UI/API must keep every result as a draft until a human approves it.
 */
export const documentEvidenceSchema = z.object({
  page: z.number().int().min(1),
  excerpt: z.string().trim().min(1).max(500),
  finding: z.string().trim().min(1).max(1_000),
}).strict();

export const documentProcessingResultSchema = z.object({
  status: z.enum(["found", "not_found", "needs_review"]),
  summary: z.string().trim().max(6_000),
  evidence: z.array(documentEvidenceSchema).max(100),
  humanReviewRequired: z.literal(true),
}).strict().superRefine((result, context) => {
  if (result.status === "found" && result.evidence.length === 0) {
    context.addIssue({
      code: "custom",
      path: ["evidence"],
      message: "Ogni informazione trovata deve avere almeno un riferimento alla pagina.",
    });
  }
  if (result.status === "not_found" && result.evidence.length > 0) {
    context.addIssue({
      code: "custom",
      path: ["evidence"],
      message: "Un risultato 'non trovato' non può contenere riferimenti presentati come prove.",
    });
  }
});

export type DocumentProcessingResult = z.infer<typeof documentProcessingResultSchema>;
