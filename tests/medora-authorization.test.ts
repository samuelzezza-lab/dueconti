import { describe, expect, it } from "vitest";
import { authorizeMedora, canAssignMedoraRole, type MedoraPrincipal } from "../src/server/medora/authorization";

const principal = (role: MedoraPrincipal["role"] = "professional", organizationId = "org-a"): MedoraPrincipal => ({
  subject: "oidc-user-123",
  organizationId,
  role,
  membershipActive: true,
});

describe("Medora authorization", () => {
  it("allows a professional to manage appointments and documents", () => {
    expect(authorizeMedora(principal(), "org-a", "appointments:write").allowed).toBe(true);
    expect(authorizeMedora(principal(), "org-a", "documents:upload").allowed).toBe(true);
  });

  it("blocks cross-organization access even when the caller supplies another tenant", () => {
    expect(authorizeMedora(principal(), "org-b", "documents:read")).toEqual({
      allowed: false,
      reason: "organization_mismatch",
    });
  });

  it("blocks inactive memberships", () => {
    expect(authorizeMedora({ ...principal(), membershipActive: false }, "org-a", "appointments:read")).toEqual({
      allowed: false,
      reason: "inactive_membership",
    });
  });

  it("keeps assistants from changing settings or deleting documents", () => {
    expect(authorizeMedora(principal("assistant"), "org-a", "settings:manage").allowed).toBe(false);
    expect(authorizeMedora(principal("assistant"), "org-a", "documents:delete").allowed).toBe(false);
  });

  it("keeps read-only users from changing records", () => {
    expect(authorizeMedora(principal("read_only"), "org-a", "appointments:write").allowed).toBe(false);
    expect(authorizeMedora(principal("read_only"), "org-a", "documents:upload").allowed).toBe(false);
  });

  it("allows only owners to assign the owner role", () => {
    expect(canAssignMedoraRole("admin", "professional")).toBe(true);
    expect(canAssignMedoraRole("admin", "owner")).toBe(false);
    expect(canAssignMedoraRole("owner", "owner")).toBe(true);
  });
});
