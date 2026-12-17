import { describe, expect, it } from "vitest";
import { createPatientNoticeVersion, normalizePatientNotice } from "../src/server/medora/patient-notice";

const valid = {
  version: "",
  controllerName: "Studio Medico di prova",
  contact: "privacy@example.invalid",
  text: "Informativa di prova sufficientemente lunga. " + "Testo informativo. ".repeat(8),
};
valid.version = createPatientNoticeVersion(valid.controllerName, valid.contact, valid.text);

describe("Sanità360 per-studio patient privacy notice", () => {
  it("accepts a complete notice with a content-derived version", () => {
    expect(normalizePatientNotice(valid)).toMatchObject({
      version: valid.version,
      controllerName: valid.controllerName,
      contact: valid.contact,
    });
  });

  it("rejects malformed or incomplete notices", () => {
    expect(normalizePatientNotice({ ...valid, version: "draft-v2" })).toBeNull();
    expect(normalizePatientNotice({ ...valid, text: "Short" })).toBeNull();
    expect(normalizePatientNotice({ ...valid, text: valid.text + "Alterato." })).toBeNull();
    expect(normalizePatientNotice({ ...valid, controllerName: "" })).toBeNull();
    expect(normalizePatientNotice({ ...valid, contact: "" })).toBeNull();
    expect(normalizePatientNotice({ ...valid, text: "x".repeat(12_001) })).toBeNull();
  });

  it("creates a stable SHA-256 version and changes it when the notice changes", () => {
    const first = createPatientNoticeVersion(valid.controllerName, valid.contact, valid.text);
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(createPatientNoticeVersion(valid.controllerName, valid.contact, valid.text)).toBe(first);
    expect(createPatientNoticeVersion(valid.controllerName, valid.contact, valid.text + " Aggiornamento.")).not.toBe(first);
  });
});
