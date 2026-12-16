import { z } from "zod";

const uuid = z.string().uuid();
const isoDateTime = z.string().datetime({ offset: true });
const sha256 = z.string().regex(/^[a-f0-9]{64}$/i, "Hash SHA-256 non valido.");

export const medoraCalendarProviderSchema = z.enum(["google", "outlook", "giponext", "alfadocs"]);

export const createAppointmentSchema = z.object({
  startsAt: isoDateTime,
  endsAt: isoDateTime,
  assignedTo: z.string().min(1).max(255).optional(),
  // Opaque internal reference only; never accept patient names or clinical notes.
  patientRef: uuid.optional(),
  calendarProvider: medoraCalendarProviderSchema.optional(),
}).strict().refine(
  (value) => Date.parse(value.endsAt) > Date.parse(value.startsAt),
  { message: "La fine dell'appuntamento deve essere successiva all'inizio.", path: ["endsAt"] },
);

export const createDocumentUploadIntentSchema = z.object({
  mediaType: z.enum([
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "text/plain",
    "text/rtf",
    "application/rtf",
    "application/vnd.oasis.opendocument.text",
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/heif",
    "image/avif",
    "image/tiff",
  ]),
  byteSize: z.number().int().min(1).max(15 * 1024 * 1024),
  sha256,
  purpose: z.enum(["document_review", "practice_check", "patient_translation"]),
}).strict();

export const createQrShareSchema = z.object({
  documentId: uuid,
  expiresAt: isoDateTime,
  maxViews: z.number().int().min(1).max(100).default(1),
}).strict().superRefine((value, context) => {
  const expiry = Date.parse(value.expiresAt);
  const now = Date.now();
  const maximumExpiry = now + 30 * 24 * 60 * 60 * 1000;
  if (expiry <= now) {
    context.addIssue({ code: "custom", path: ["expiresAt"], message: "La condivisione QR deve avere una scadenza futura." });
  } else if (expiry > maximumExpiry) {
    context.addIssue({ code: "custom", path: ["expiresAt"], message: "La scadenza QR non può superare 30 giorni." });
  }
});

export const createTranslationJobSchema = z.object({
  documentId: uuid.optional(),
  text: z.string().trim().min(1).max(20_000).optional(),
  targetLanguage: z.enum([
    "it", "en", "fr", "es", "de", "pt", "ro", "sq", "ar", "zh",
    "ru", "uk", "pl", "bn", "hi", "ur", "pa", "tr", "nl", "el",
    "sr", "hr", "bg", "hu", "cs", "sk", "sv", "ja", "tl", "fa",
  ]),
  simplifiedLanguage: z.boolean().default(false),
  // Review by a qualified human is mandatory for every patient-facing output.
  humanReviewRequired: z.literal(true).default(true),
}).strict().refine(
  (value) => Boolean(value.documentId) !== Boolean(value.text),
  { message: "Indica un documento oppure un testo, non entrambi.", path: ["documentId"] },
);

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type CreateDocumentUploadIntentInput = z.infer<typeof createDocumentUploadIntentSchema>;
export type CreateQrShareInput = z.infer<typeof createQrShareSchema>;
export type CreateTranslationJobInput = z.infer<typeof createTranslationJobSchema>;
