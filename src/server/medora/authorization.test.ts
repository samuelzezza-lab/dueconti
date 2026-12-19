import { describe, expect, it } from "vitest";
import { authorizeMedora, canAssignMedoraRole, type MedoraPrincipal } from "./authorization";

const principal = (role: MedoraPrincipal["role"]): MedoraPrincipal => ({
  subject: "verified-subject",
  organizationId: "org-a",
  role,
  membershipActive: true,
});

describe("enterprise permission boundaries", () => {
  it("reserves organization-wide security and identity administration for owners", () => {
    for (const role of ["admin", "professional", "assistant", "read_only"] as const) {
      expect(authorizeMedora(principal(role), "org-a", "security:manage").allowed).toBe(false);
      expect(authorizeMedora(principal(role), "org-a", "identity:manage").allowed).toBe(false);
      expect(authorizeMedora(principal(role), "org-a", "organization:manage").allowed).toBe(false);
    }
    expect(authorizeMedora(principal("owner"), "org-a", "security:manage").allowed).toBe(true);
    expect(authorizeMedora(principal("owner"), "org-a", "identity:manage").allowed).toBe(true);
  });

  it("allows audit review to owners and administrators, never professionals or assistants", () => {
    expect(authorizeMedora(principal("owner"), "org-a", "audit:read").allowed).toBe(true);
    expect(authorizeMedora(principal("admin"), "org-a", "audit:read").allowed).toBe(true);
    for (const role of ["professional", "assistant", "read_only"] as const) {
      expect(authorizeMedora(principal(role), "org-a", "audit:read").allowed).toBe(false);
    }
    expect(authorizeMedora(principal("admin"), "org-a", "audit:export").allowed).toBe(false);
  });

  it("does not allow professionals to manage departments", () => {
    expect(authorizeMedora(principal("professional"), "org-a", "departments:read").allowed).toBe(true);
    expect(authorizeMedora(principal("professional"), "org-a", "departments:manage").allowed).toBe(false);
    expect(authorizeMedora(principal("admin"), "org-a", "departments:manage").allowed).toBe(true);
  });

  it("limits patient PDF approval and export to clinical professionals and administrators", () => {
    for (const role of ["owner", "admin", "professional"] as const) {
      expect(authorizeMedora(principal(role), "org-a", "documents:patient_pdf").allowed).toBe(true);
    }
    for (const role of ["assistant", "read_only"] as const) {
      expect(authorizeMedora(principal(role), "org-a", "documents:patient_pdf").allowed).toBe(false);
    }
  });

  it("rejects inactive memberships and organization switching", () => {
    expect(authorizeMedora({ ...principal("owner"), membershipActive: false }, "org-a", "audit:read"))
      .toEqual({ allowed: false, reason: "inactive_membership" });
    expect(authorizeMedora(principal("owner"), "org-b", "audit:read"))
      .toEqual({ allowed: false, reason: "organization_mismatch" });
  });

  it("does not let administrators create or promote another owner", () => {
    expect(canAssignMedoraRole("admin", "owner")).toBe(false);
    expect(canAssignMedoraRole("owner", "owner")).toBe(true);
    expect(canAssignMedoraRole("admin", "professional")).toBe(true);
  });
});
