import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const apiRoot = resolve(process.cwd(), "src/app/api");
const uploadRoute = readFileSync(join(apiRoot, "medora/documents/route.ts"), "utf8");
const documentTextRoute = readFileSync(join(apiRoot, "medora/documents/[documentId]/text/route.ts"), "utf8");
const aiRoute = readFileSync(join(apiRoot, "medora/ai/route.ts"), "utf8");

describe("Sanità360 document processing security contract", () => {
  it("keeps document upload opt-in behind both infrastructure and approval gates", () => {
    expect(uploadRoute).toContain('process.env.MEDORA_DOCUMENT_UPLOAD_ENABLED !== "true"');
    expect(uploadRoute).toContain("isMedoraDocumentProcessingApproved(process.env)");
    expect(uploadRoute).toContain("readBoundedBody(request, MAX_REQUEST_BYTES)");
    expect(uploadRoute).toContain("MAX_FILE_BYTES = 15 * 1024 * 1024");
  });

  it("requires a verified active session, organization membership, MFA and department access", () => {
    for (const source of [uploadRoute, documentTextRoute, aiRoute]) {
      expect(source).toContain("auth.getUser(token)");
      expect(source).toContain("isActiveMedoraAuthSession");
      expect(source).toContain("requireMedoraMfaForOrganization");
      expect(source).toContain("requireMedoraResourceDepartmentAccess");
    }
    expect(uploadRoute).toContain('"documents:upload"');
    expect(documentTextRoute).toContain('"documents:read"');
  });

  it("scans and extracts the exact uploaded bytes before making a document usable", () => {
    const quarantineUpload = uploadRoute.indexOf('.from(QUARANTINE_BUCKET)');
    const antivirus = uploadRoute.indexOf("scanMedoraDocument(bytes, mediaType, checksum, process.env)");
    const extraction = uploadRoute.indexOf("extractMedoraDocument(bytes, mediaType, checksum, process.env)");
    const extractedTextUpload = uploadRoute.indexOf('.from(BUCKET).upload(extractedTextKey');
    const originalUpload = uploadRoute.indexOf('.from(BUCKET)\n    .upload(objectKey');
    const metadataInsert = uploadRoute.indexOf('.from("documents")\n    .insert(');
    const auditInsert = uploadRoute.indexOf('.from("audit_events").insert({');
    const cleanTransition = uploadRoute.indexOf('.update({ scan_status: "clean" })');

    expect(quarantineUpload).toBeGreaterThan(-1);
    expect(antivirus).toBeGreaterThan(quarantineUpload);
    expect(extraction).toBeGreaterThan(antivirus);
    expect(extractedTextUpload).toBeGreaterThan(extraction);
    expect(originalUpload).toBeGreaterThan(extractedTextUpload);
    expect(metadataInsert).toBeGreaterThan(originalUpload);
    expect(auditInsert).toBeGreaterThan(metadataInsert);
    expect(cleanTransition).toBeGreaterThan(auditInsert);
    expect(uploadRoute).toContain("scan_status: \"pending\"");
  });

  it("requires a clean, department-authorized document and audits extracted-text reads", () => {
    expect(documentTextRoute).toContain('document.scan_status !== "clean"');
    expect(documentTextRoute).toContain('document.extraction_status !== "completed"');
    expect(documentTextRoute).toContain("isCanonicalUuid(documentId)");
    expect(documentTextRoute).toContain("decodeStrictUtf8(extractedBytes)");
    expect(documentTextRoute).toContain('action: "document_text_read"');
    expect(documentTextRoute.indexOf("auditError")).toBeLessThan(documentTextRoute.indexOf("return NextResponse.json({\n      documentId"));
    expect(documentTextRoute).toContain("humanReviewRequired: true");
  });

  it("does not send a document to AI before legal approval and document authorization", () => {
    expect(aiRoute).toContain('process.env.MEDORA_AI_PROCESSING_APPROVED !== "true"');
    expect(aiRoute).toContain("organizationSector.sectorId !== input.sectorId");
    expect(aiRoute).toContain("sectorId: organizationSector.sectorId");
    expect(aiRoute).toContain('document.scan_status !== "clean"');
    expect(aiRoute).toContain("requireMedoraResourceDepartmentAccess");
    expect(aiRoute.indexOf("document_ai_processing")).toBeLessThan(aiRoute.indexOf("runMedoraAiTask("));
    expect(aiRoute).toContain("human_review_required: true");
  });
});
