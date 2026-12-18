import type { MedoraPermission } from "./authorization";

export const medoraAiTasks = [
  "voice_report_from_transcript",
  "patient_history_summary",
  "professional_document_assistance",
  "physio_cycle_report",
  "colleague_letter_draft",
  "patient_instruction_sheet",
  "practice_reimbursement_check",
  "practice_record_audit",
  "practice_prescription_check",
  "practice_fse_readiness",
  "practice_studio_status",
  "patient_communication_translation",
  "appointment_administrative_message",
  "assistant_chat",
  "professional_assistant_chat",
] as const;

export type MedoraAiTask = (typeof medoraAiTasks)[number];

export type MedoraAiPolicyDecision =
  | { allowed: true; permission: MedoraPermission; humanReviewRequired: true }
  | { allowed: false; reason: "task_not_allowed" };

const taskPermissions: Record<MedoraAiTask, MedoraPermission> = {
  voice_report_from_transcript: "documents:read",
  patient_history_summary: "documents:read",
  professional_document_assistance: "documents:read",
  physio_cycle_report: "documents:read",
  colleague_letter_draft: "documents:read",
  patient_instruction_sheet: "documents:read",
  practice_reimbursement_check: "documents:read",
  practice_record_audit: "documents:read",
  practice_prescription_check: "documents:read",
  practice_fse_readiness: "documents:read",
  practice_studio_status: "documents:read",
  patient_communication_translation: "documents:read",
  appointment_administrative_message: "appointments:read",
  assistant_chat: "documents:read",
  professional_assistant_chat: "documents:read",
};

/**
 * The enabled document and practice tasks are limited to the ten workflows
 * presented in the professional workspace. All generated content requires
 * human verification; no diagnosis, prescription or legal certification.
 */
export function decideMedoraAiTask(task: string): MedoraAiPolicyDecision {
  if (!medoraAiTasks.includes(task as MedoraAiTask)) {
    return { allowed: false, reason: "task_not_allowed" };
  }
  return {
    allowed: true,
    permission: taskPermissions[task as MedoraAiTask],
    humanReviewRequired: true,
  };
}

const healthcareOnlyTasks = new Set<MedoraAiTask>([
  "voice_report_from_transcript",
  "patient_history_summary",
  "professional_document_assistance",
  "physio_cycle_report",
  "colleague_letter_draft",
  "patient_instruction_sheet",
  "practice_reimbursement_check",
  "practice_record_audit",
  "practice_prescription_check",
  "practice_fse_readiness",
  "practice_studio_status",
  "patient_communication_translation",
  "appointment_administrative_message",
]);

/** Clinical/patient workflows are available only in a server-bound healthcare workspace. */
export function isHealthcareMedoraAiTask(task: string): boolean {
  return healthcareOnlyTasks.has(task as MedoraAiTask);
}

/**
 * A globally approved AI processor must still be explicitly approved for the
 * immutable sector assigned to the organization. Missing or malformed lists
 * fail closed; client-supplied sector values must never be used here.
 */
export function isMedoraAiSectorApproved(sectorId: string, configuredSectors: string | undefined): boolean {
  if (typeof sectorId !== "string" || !/^[a-z][a-z0-9_-]{1,63}$/.test(sectorId) ||
      typeof configuredSectors !== "string" || configuredSectors.length > 512) {
    return false;
  }
  const entries = configuredSectors.split(",").map((entry) => entry.trim());
  if (entries.length === 0 || entries.some((entry) => !/^[a-z][a-z0-9_-]{1,63}$/.test(entry))) {
    return false;
  }
  // Duplicate entries often indicate a broken deployment configuration.
  // Reject the whole list instead of silently normalizing it.
  if (new Set(entries).size !== entries.length) return false;
  return new Set(entries).has(sectorId);
}
