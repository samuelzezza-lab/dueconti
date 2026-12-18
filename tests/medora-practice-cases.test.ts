import { describe, expect, it } from "vitest";
import { parsePracticeCaseInput } from "../src/server/medora/practice-cases";

const organizationId = "11111111-1111-4111-8111-111111111111";
const documentId = "22222222-2222-4222-8222-222222222222";

describe("Sanità360 persistent practice checklist validation", () => {
  it("accepts a minimal checklist record without storing patient text", () => {
    expect(parsePracticeCaseInput({
      organizationId,
      task: "practice_fse_readiness",
      profession: "doctor",
      status: "in_progress",
      checkedItems: [0, 2, 4],
      documentId,
    }, organizationId)).toEqual({
      organizationId,
      task: "practice_fse_readiness",
      profession: "doctor",
      status: "in_progress",
      checkedItems: [0, 2, 4],
      documentId,
    });
  });

  it("accepts doctor, physiotherapist and nurse practice profiles", () => {
    const base = {
      organizationId,
      task: "practice_record_audit",
      status: "in_progress",
      checkedItems: [],
      documentId: null,
    };
    expect(parsePracticeCaseInput({ ...base, profession: "doctor" }, organizationId)?.profession).toBe("doctor");
    expect(parsePracticeCaseInput({ ...base, profession: "physio" }, organizationId)?.profession).toBe("physio");
    expect(parsePracticeCaseInput({ ...base, profession: "nurse" }, organizationId)?.profession).toBe("nurse");
  });

  it("rejects non-canonical organization identifiers even when the payload matches", () => {
    const base = {
      organizationId,
      task: "practice_fse_readiness",
      profession: "doctor",
      status: "in_progress",
      checkedItems: [],
      documentId: null,
    };
    expect(parsePracticeCaseInput(base, "not-a-uuid")).toBeNull();
    expect(parsePracticeCaseInput(base, "aaaaaaaa-aaaa-0aaa-8aaa-aaaaaaaaaaaa")).toBeNull();
  });

  it("rejects cross-tenant or unsupported task/profession/status values", () => {
    const base = {
      organizationId,
      task: "practice_fse_readiness",
      profession: "doctor",
      status: "in_progress",
      checkedItems: [],
      documentId: null,
    };
    expect(parsePracticeCaseInput({ ...base, organizationId: documentId }, organizationId)).toBeNull();
    expect(parsePracticeCaseInput({ ...base, task: "diagnose_patient" }, organizationId)).toBeNull();
    expect(parsePracticeCaseInput({ ...base, profession: "patient" }, organizationId)).toBeNull();
    expect(parsePracticeCaseInput({ ...base, status: "approved" }, organizationId)).toBeNull();
  });

  it("rejects malformed, duplicate, negative and out-of-range checklist indices", () => {
    const base = {
      organizationId,
      task: "practice_record_audit",
      profession: "nurse",
      status: "in_progress",
      documentId: null,
    };
    expect(parsePracticeCaseInput({ ...base, checkedItems: [1, 1] }, organizationId)).toBeNull();
    expect(parsePracticeCaseInput({ ...base, checkedItems: [-1] }, organizationId)).toBeNull();
    expect(parsePracticeCaseInput({ ...base, checkedItems: [30] }, organizationId)).toBeNull();
    expect(parsePracticeCaseInput({ ...base, checkedItems: ["1"] }, organizationId)).toBeNull();
    expect(parsePracticeCaseInput({ ...base, checkedItems: Array.from({ length: 31 }, (_, i) => i) }, organizationId)).toBeNull();
  });

  it("rejects checklist indices that do not exist for the selected task and profession", () => {
    const base = {
      organizationId,
      task: "practice_record_audit",
      profession: "doctor",
      status: "in_progress",
      documentId: null,
    };
    expect(parsePracticeCaseInput({ ...base, checkedItems: [4] }, organizationId)).not.toBeNull();
    expect(parsePracticeCaseInput({ ...base, checkedItems: [5] }, organizationId)).toBeNull();
    expect(parsePracticeCaseInput({ ...base, task: "practice_studio_status", checkedItems: [4] }, organizationId)).toBeNull();
  });

  it("allows completed status only when every required checklist item is checked", () => {
    const base = {
      organizationId,
      task: "practice_fse_readiness",
      profession: "doctor",
      status: "completed",
      documentId: null,
    };
    expect(parsePracticeCaseInput({ ...base, checkedItems: [0, 1, 2, 3, 4] }, organizationId)).toBeNull();
    expect(parsePracticeCaseInput({ ...base, checkedItems: [0, 1, 2, 3, 4, 5] }, organizationId)?.status).toBe("completed");
  });

  it("rejects UUID-shaped but non-canonical linked document identifiers", () => {
    const base = {
      organizationId,
      task: "practice_prescription_check",
      profession: "doctor",
      status: "in_progress",
      checkedItems: [0],
    };
    for (const documentId of [
      "aaaaaaaa-aaaa-0aaa-8aaa-aaaaaaaaaaaa",
      "aaaaaaaa-aaaa-4aaa-7aaa-aaaaaaaaaaaa",
      "aaaaaaaa_aaaa_4aaa_8aaa_aaaaaaaaaaaa",
    ]) {
      expect(parsePracticeCaseInput({ ...base, documentId }, organizationId)).toBeNull();
    }
  });

  it("rejects invalid linked document IDs and accepts an omitted document", () => {
    const base = {
      organizationId,
      task: "practice_prescription_check",
      profession: "doctor",
      status: "in_progress",
      checkedItems: [0],
    };
    expect(parsePracticeCaseInput({ ...base, documentId: "not-a-uuid" }, organizationId)).toBeNull();
    expect(parsePracticeCaseInput(base, organizationId)?.documentId).toBeNull();
  });
});
