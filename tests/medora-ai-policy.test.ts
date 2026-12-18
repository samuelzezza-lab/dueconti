import { describe, expect, it } from "vitest";
import { decideMedoraAiTask } from "../src/server/medora/ai-policy";

const enabledTasks = [
  "voice_report_from_transcript", "patient_history_summary", "physio_cycle_report",
  "colleague_letter_draft", "patient_instruction_sheet", "practice_reimbursement_check",
  "practice_record_audit", "practice_prescription_check", "practice_fse_readiness",
  "practice_studio_status", "patient_communication_translation", "appointment_administrative_message",
  "assistant_chat",
];

describe("Sanità360 AI task policy", () => {
  it("allows the ten defined document/practice workflows and existing translation/agenda tasks", () => {
    for (const task of enabledTasks) expect(decideMedoraAiTask(task).allowed).toBe(true);
    for (const task of ["administrative_document_extraction", "administrative_document_summary", "administrative_document_comparison", "administrative_document_draft", "practice_completeness_check"]) {
      expect(decideMedoraAiTask(task)).toEqual({ allowed: false, reason: "task_not_allowed" });
    }
  });
  it("rejects diagnosis, triage, treatment and unknown tasks", () => {
    for (const task of ["diagnosis", "triage", "treatment", "clinical_decision", "anything"]) {
      expect(decideMedoraAiTask(task)).toEqual({ allowed: false, reason: "task_not_allowed" });
    }
  });
  it("requires human review for every enabled task", () => {
    for (const task of enabledTasks) {
      const result = decideMedoraAiTask(task);
      expect(result.allowed && result.humanReviewRequired).toBe(true);
    }
  });
});
