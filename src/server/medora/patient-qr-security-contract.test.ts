import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd(), "src/app/api");

describe("patient QR security contract", () => {
  it("requires recipient and privacy confirmation before claiming a QR", () => {
    const source = readFileSync(join(root, "patient/qr/claim/route.ts"), "utf8");
    expect(source).toContain("recipientConfirmed !== true");
    expect(source).toContain("privacyNoticeRead !== true");
    expect(source).toContain("hashQrToken(input.token)");
    expect(source).toContain('rpc("claim_patient_qr"');
    expect(source).toContain("httpOnly: true");
    expect(source).toContain('sameSite: "strict"');
    expect(source).toContain("consumeMedoraRateLimit");
    expect(source).toContain("Cache-Control");
  });

  it("reads only the approved patient message through the scoped session RPC", () => {
    const source = readFileSync(join(root, "patient/qr/message/route.ts"), "utf8");
    expect(source).toContain('rpc("read_patient_qr_message"');
    expect(source).toContain("hashQrToken(sessionToken)");
    expect(source).toContain("content_sha256");
    expect(source).toContain("humanApproved: true");
    expect(source).toContain("Cache-Control");
    expect(source).toContain("consumeMedoraRateLimit");
  });

  it("requires MFA and department access for professional QR management", () => {
    const source = readFileSync(join(root, "medora/qr-shares/route.ts"), "utf8");
    expect(source).toContain("requireMedoraMfaForOrganization");
    expect(source).toContain("requireMedoraResourceDepartmentAccess");
    expect(source).toContain("departmentAccess.allowed");
  });
});
