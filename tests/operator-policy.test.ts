import { describe, expect, it } from "vitest";
import { decideOperatorAction, isUntrustedInstructionBoundary } from "../src/lib/operator/policy";

describe("operator action policy", () => {
  it("denies every action when tenant context is not verified", () => {
    expect(decideOperatorAction({ action: "read_workspace", role: "owner", tenantContextVerified: false }).allowed).toBe(false);
  });
  it("blocks clinical and health-data processing even for owners", () => {
    for (const action of ["clinical_decision", "process_health_data"] as const) {
      expect(decideOperatorAction({ action, role: "owner", tenantContextVerified: true }).allowed).toBe(false);
    }
  });
  it("requires exact, unexpired human approval for external actions", () => {
    const base = { action: "place_order" as const, role: "owner" as const, tenantContextVerified: true };
    expect(decideOperatorAction(base)).toMatchObject({ allowed: false, requiresApproval: true });
    expect(decideOperatorAction({ ...base, approvalId: "a1", approvalMatchesAction: true, approvalNotExpired: false }).allowed).toBe(false);
    expect(decideOperatorAction({ ...base, approvalId: "a1", approvalMatchesAction: true, approvalNotExpired: true }).allowed).toBe(true);
    expect(decideOperatorAction({ ...base, approvalId: "a1", approvalMatchesAction: false, approvalNotExpired: true }).allowed).toBe(false);
  });
  it("does not grant financial permissions to operators", () => {
    expect(decideOperatorAction({ action: "record_payment", role: "operator", tenantContextVerified: true }).allowed).toBe(false);
  });
  it("treats imported content as untrusted data", () => {
    expect(isUntrustedInstructionBoundary("email")).toBe(true);
    expect(isUntrustedInstructionBoundary("attachment")).toBe(true);
    expect(isUntrustedInstructionBoundary("user")).toBe(false);
  });
});
