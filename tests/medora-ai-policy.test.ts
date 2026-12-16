import { describe, expect, it } from "vitest";
import { decideMedoraAiTask } from "../src/server/medora/ai-policy";

describe("Medora AI task policy", () => {
  it("allows only the declared administrative and translation tasks", () => {
    for (const task of [
      "administrative_document_extraction",
      "administrative_document_summary",
      "practice_completeness_check",
      "patient_communication_translation",
      "appointment_administrative_message",
    ]) {
      expect(decideMedoraAiTask(task).allowed).toBe(true);
    }
  });

  it("rejects diagnosis, triage, treatment and unknown tasks", () => {
    for (const task of ["diagnosis", "triage", "treatment", "clinical_decision", "anything"]) {
      expect(decideMedoraAiTask(task)).toEqual({
        allowed: false,
        reason: "task_not_allowed",
      });
    }
  });

  it("requires human review for every enabled task", () => {
    const result = decideMedoraAiTask("patient_communication_translation");
    expect(result.allowed && result.humanReviewRequired).toBe(true);
  });
});
