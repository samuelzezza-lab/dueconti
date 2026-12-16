import { describe, expect, it } from "vitest";
import { getConfiguredPatientNotice, PATIENT_NOTICE_VERSION } from "../src/server/medora/patient-notice";

const valid = {
  MEDORA_PATIENT_NOTICE_VERSION: PATIENT_NOTICE_VERSION,
  MEDORA_PATIENT_CONTROLLER_NAME: "Studio Medico di prova",
  MEDORA_PATIENT_CONTACT: "privacy@example.invalid",
  MEDORA_PATIENT_NOTICE_TEXT: "Informativa di prova sufficientemente lunga. " + "Testo informativo. ".repeat(8),
};

describe("Sanità360 patient privacy notice gate", () => {
  it("returns a notice only when version, controller, contact and text are configured", () => {
    expect(getConfiguredPatientNotice(valid)).toMatchObject({
      version: PATIENT_NOTICE_VERSION,
      controllerName: "Studio Medico di prova",
      contact: "privacy@example.invalid",
    });
  });

  it("fails closed when the notice is missing or uses an unknown version", () => {
    expect(getConfiguredPatientNotice({})).toBeNull();
    expect(getConfiguredPatientNotice({ ...valid, MEDORA_PATIENT_NOTICE_VERSION: "draft-v2" })).toBeNull();
    expect(getConfiguredPatientNotice({ ...valid, MEDORA_PATIENT_NOTICE_TEXT: "Short" })).toBeNull();
    expect(getConfiguredPatientNotice({ ...valid, MEDORA_PATIENT_CONTROLLER_NAME: "" })).toBeNull();
    expect(getConfiguredPatientNotice({ ...valid, MEDORA_PATIENT_CONTACT: "" })).toBeNull();
  });
});
