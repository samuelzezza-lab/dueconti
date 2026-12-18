import { describe, expect, it } from "vitest";
import { decideMedoraAiTask, isHealthcareMedoraAiTask, isMedoraAiSectorApproved } from "../src/server/medora/ai-policy";

const enabledTasks = [
  "voice_report_from_transcript", "patient_history_summary", "professional_document_assistance", "physio_cycle_report",
  "colleague_letter_draft", "patient_instruction_sheet", "practice_reimbursement_check",
  "practice_record_audit", "practice_prescription_check", "practice_fse_readiness",
  "practice_studio_status", "patient_communication_translation", "appointment_administrative_message",
  "assistant_chat", "professional_assistant_chat",
];

describe("Sanità360 AI task policy", () => {
  it("allows defined sector and healthcare assistant tasks", () => {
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
  it("marks patient and clinical-administration workflows as healthcare-only", () => {
    for (const task of enabledTasks.filter((task) => !["assistant_chat", "professional_assistant_chat"].includes(task))) expect(isHealthcareMedoraAiTask(task)).toBe(true);
    expect(isHealthcareMedoraAiTask("assistant_chat")).toBe(false);
    expect(isHealthcareMedoraAiTask("professional_assistant_chat")).toBe(false);
    expect(isHealthcareMedoraAiTask("unknown")).toBe(false);
  });
  it("requires human review for every enabled task", () => {
    for (const task of enabledTasks) {
      const result = decideMedoraAiTask(task);
      expect(result.allowed && result.humanReviewRequired).toBe(true);
    }
  });
});

describe("AI sector release approval", () => {
  it("fails closed when the sector allowlist is missing or empty", () => {
    expect(isMedoraAiSectorApproved("health", undefined)).toBe(false);
    expect(isMedoraAiSectorApproved("health", "")).toBe(false);
    expect(isMedoraAiSectorApproved("health", "   ")).toBe(false);
  });

  it("approves only explicitly listed sectors", () => {
    expect(isMedoraAiSectorApproved("health", "health")).toBe(true);
    expect(isMedoraAiSectorApproved("legal", "health, legal")).toBe(true);
    expect(isMedoraAiSectorApproved("electrician", "health,legal")).toBe(false);
  });

  it("rejects malformed entries instead of partially accepting the list", () => {
    expect(isMedoraAiSectorApproved("health", "health,")).toBe(false);
    expect(isMedoraAiSectorApproved("health", "health, Legal")).toBe(false);
    expect(isMedoraAiSectorApproved("health", "health,health;legal")).toBe(false);
    expect(isMedoraAiSectorApproved("health", "x".repeat(513))).toBe(false);
  });

  it("does not normalize sector identifiers into a different approval", () => {
    expect(isMedoraAiSectorApproved("Health", "health")).toBe(false);
    expect(isMedoraAiSectorApproved("health", "HEALTH")).toBe(false);
  });

  it("rejects duplicate sector approvals instead of silently normalizing them", () => {
    expect(isMedoraAiSectorApproved("health", "health,health")).toBe(false);
    expect(isMedoraAiSectorApproved("legal", "health, legal,health")).toBe(false);
  });
});
