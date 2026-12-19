import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const route = readFileSync(
  resolve(process.cwd(), "src/app/api/medora/patient-pdf/route.ts"),
  "utf8",
);
const approvalHandler = route.slice(route.indexOf("export async function POST"));

describe("Sanità360 patient PDF route security contract", () => {
  it("requires a live authenticated session, healthcare workspace and MFA", () => {
    expect(route).toContain('auth.getUser(token)');
    expect(route).toContain("isActiveMedoraAuthSession");
    expect(route).toContain('"documents:patient_pdf"');
    expect(route).toContain("isHealthcareWorkPilotOrganization");
    expect(route).toContain("requireMedoraMfaForOrganization");
  });

  it("requires an explicit professional approval and bounds the submitted content", () => {
    expect(route).toContain("input.humanApproved !== true");
    expect(route).toContain("MAX_CONTENT_CHARS");
    expect(route).toContain("MAX_CONTENT_BYTES");
    expect(route).toContain("languages.has(input.language)");
    expect(route).toContain("isCanonicalUuid(input.documentId)");
  });

  it("only approves content for a clean, extracted document in an authorized department", () => {
    expect(route).toContain('document.scan_status !== "clean"');
    expect(route).toContain('document.extraction_status !== "completed"');
    expect(route).toContain("requireMedoraResourceDepartmentAccess");
    expect(route).toContain("create_patient_message_version");
    expect(route).toContain("p_approved_by: auth.userId");
  });

  it("stores the approved copy privately and requires audit before creating the version", () => {
    expect(route).toContain('const BUCKET = "sanita360-private-documents"');
    expect(route).toContain('action: "patient_pdf_approval_requested"');
    expect(approvalHandler.indexOf("if (auditError)")).toBeLessThan(approvalHandler.indexOf("create_patient_message_version"));
    expect(route).toContain("cleanupMedoraUploadArtifacts");
  });

  it("rechecks source-document and department access before export and verifies content integrity", () => {
    expect(route).toContain('action: "patient_pdf_export"');
    expect(route).toContain("version.content_sha256");
    expect(route).toContain("createHash(\"sha256\")");
    expect(route).toContain("isSafePatientMessageObjectKey");
    expect(route).toContain("humanApproved: true");
  });

  it("prevents caching and framing of patient-facing document responses", () => {
    expect(route).toContain('"Cache-Control": "no-store, max-age=0"');
    expect(route).toContain('"Referrer-Policy": "no-referrer"');
    expect(route).toContain('"Content-Security-Policy": "default-src \'none\'; frame-ancestors \'none\'"');
  });
});
