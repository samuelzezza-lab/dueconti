export type MedoraDocumentReleaseEnvironment = Record<string, string | undefined>;

/**
 * Separate privacy/contract release gate for processing uploaded health documents.
 * Infrastructure readiness alone must never authorize health-data processing.
 */
export function isMedoraDocumentProcessingApproved(env: MedoraDocumentReleaseEnvironment): boolean {
  return env.MEDORA_DOCUMENT_PROCESSING_APPROVED === "true";
}
