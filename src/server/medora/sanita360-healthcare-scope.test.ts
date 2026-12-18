import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { decideMedoraAiTask, isHealthcareMedoraAiTask } from "./ai-policy";

const healthcareTasks = [
  "voice_report_from_transcript",
  "patient_history_summary",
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
] as const;

describe("Sanità360 healthcare-only AI boundary", () => {
  it("classifies every patient and clinical-administrative workflow as healthcare-only", () => {
    for (const task of healthcareTasks) {
      expect(isHealthcareMedoraAiTask(task), task).toBe(true);
      expect(decideMedoraAiTask(task).allowed, task).toBe(true);
    }
  });

  it("does not classify generic assistant chat as a patient workflow", () => {
    expect(isHealthcareMedoraAiTask("professional_assistant_chat")).toBe(false);
  });

  it("binds the AI request to the server-verified organization sector", () => {
    const source = readFileSync(
      resolve(process.cwd(), "src/app/api/medora/ai/route.ts"),
      "utf8",
    );
    expect(source).toContain("getWorkPilotOrganizationSector(admin, context.principal.organizationId)");
    expect(source).toContain("organizationSector.sectorId !== input.sectorId");
    expect(source).toContain("isHealthcareMedoraAiTask(input.task) && organizationSector.sectorId !== \"health\"");
    expect(source).toContain("sectorId: organizationSector.sectorId");
  });

  it("restricts document upload, listing and deletion to healthcare workspaces", () => {
    const uploadAndList = readFileSync(
      resolve(process.cwd(), "src/app/api/medora/documents/route.ts"),
      "utf8",
    );
    const deletion = readFileSync(
      resolve(process.cwd(), "src/app/api/medora/documents/[documentId]/route.ts"),
      "utf8",
    );
    expect(uploadAndList).toContain('organizationSector.sectorId !== "health"');
    expect(uploadAndList).toContain('sectorId !== "health"');
    expect(deletion).toContain('organizationSector.sectorId !== "health"');
  });

  it("requires a healthcare workspace before patient QR creation", () => {
    const source = readFileSync(
      resolve(process.cwd(), "src/app/api/medora/qr-shares/route.ts"),
      "utf8",
    );
    expect(source).toContain("isHealthcareWorkPilotOrganization(admin, context.principal.organizationId)");
    expect(source).toContain("isPatientQrReleaseEnabled()");
  });
});
