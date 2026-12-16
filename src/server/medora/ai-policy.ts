import type { MedoraPermission } from "./authorization";

export const medoraAiTasks = [
  "administrative_document_extraction",
  "administrative_document_summary",
  "administrative_document_comparison",
  "administrative_document_draft",
  "practice_completeness_check",
  "patient_communication_translation",
  "appointment_administrative_message",
] as const;

export type MedoraAiTask = (typeof medoraAiTasks)[number];

export type MedoraAiPolicyDecision =
  | { allowed: true; permission: MedoraPermission; humanReviewRequired: true }
  | { allowed: false; reason: "task_not_allowed" };

const taskPermissions: Record<MedoraAiTask, MedoraPermission> = {
  administrative_document_extraction: "documents:read",
  administrative_document_summary: "documents:read",
  administrative_document_comparison: "documents:read",
  administrative_document_draft: "documents:read",
  practice_completeness_check: "documents:read",
  patient_communication_translation: "documents:read",
  appointment_administrative_message: "appointments:read",
};

/**
 * Only administrative and communication support is enabled by this gateway.
 * Diagnosis, triage, treatment recommendations and autonomous clinical
 * decisions are deliberately not exposed as AI tasks.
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
