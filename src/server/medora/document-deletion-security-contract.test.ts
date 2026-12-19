import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const apiRoot = resolve(process.cwd(), "src/app/api");

describe("document deletion security contract", () => {
  it("requires an active authenticated session, MFA, tenant and department authorization", () => {
    const source = readFileSync(join(apiRoot, "medora/documents/[documentId]/route.ts"), "utf8");
    expect(source).toContain("isActiveMedoraAuthSession");
    expect(source).toContain("requireMedoraMfaForOrganization");
    expect(source).toContain("resolveMedoraRequestContext");
    expect(source).toContain("getWorkPilotOrganizationSector");
    expect(source).toContain('organizationSector.sectorId !== "health"');
    expect(source).toContain("requireMedoraResourceDepartmentAccess");
    expect(source).toContain("departmentAccess.allowed");
  });

  it("records the deletion audit event before removing private document bytes and keeps retired QR flows out", () => {
    const source = readFileSync(join(apiRoot, "medora/documents/[documentId]/route.ts"), "utf8");
    const audit = source.indexOf('action: "document_deletion_started"');
    const deletion = source.indexOf("completeDocumentDeletion({");
    expect(audit).toBeGreaterThan(-1);
    expect(deletion).toBeGreaterThan(audit);
    expect(source).not.toContain("unusedQrRevokeError");
    expect(source).not.toContain("patientSessionRevokeError");
    expect(source).not.toContain("qr_shares");
    expect(source).toContain("document_deletion_started");
  });

  it("checks and removes quarantine objects before writing the deletion tombstone", () => {
    const source = readFileSync(join(apiRoot, "medora/documents/[documentId]/route.ts"), "utf8");
    const quarantineList = source.indexOf('.from(QUARANTINE_BUCKET)');
    const quarantineRemove = source.indexOf('.remove(quarantineKeys)');
    const tombstone = source.indexOf("writeTombstone: async");
    expect(quarantineList).toBeGreaterThan(-1);
    expect(quarantineRemove).toBeGreaterThan(quarantineList);
    expect(tombstone).toBeGreaterThan(quarantineRemove);
    expect(source).toContain("collectSafeQuarantineObjectKeys");
    expect(source).toContain("quarantineKeys.length + pageKeys.length > 500");
  });

  it("does not finalize database metadata until storage removal and tombstone persistence succeed", () => {
    const source = readFileSync(join(process.cwd(), "src/server/medora/document-lifecycle.ts"), "utf8");
    expect(source.indexOf("input.removeStorage()")).toBeLessThan(source.indexOf("input.writeTombstone()"));
    expect(source.indexOf("input.writeTombstone()")).toBeLessThan(source.indexOf("input.finalizeDatabase()"));
  });
});
