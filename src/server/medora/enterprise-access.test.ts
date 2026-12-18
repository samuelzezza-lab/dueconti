import { describe, expect, it, vi } from "vitest";
import { resolveDepartmentContext } from "./enterprise-access";
import type { MembershipRecord } from "./request-context";

const identity = { subject: "user-1" };
const orgMemberships: MembershipRecord[] = [{
  organizationId: "org-1", role: "professional", status: "active",
}];
const orgReader = { listForSubject: vi.fn(async () => orgMemberships) };

describe("enterprise department authorization", () => {
  it("allows a member only in a department explicitly assigned to that subject", async () => {
    const departmentReader = {
      listForSubjectAndOrganization: vi.fn(async () => [{
        organizationId: "org-1", departmentId: "dept-1",
        userSubject: "user-1", status: "active" as const,
      }]),
    };
    const result = await resolveDepartmentContext(
      identity, "org-1", "dept-1", "documents:read", orgReader, departmentReader,
    );
    expect(result).toEqual({
      ok: true,
      principal: {
        subject: "user-1", organizationId: "org-1",
        role: "professional", membershipActive: true,
      },
      departmentId: "dept-1",
    });
  });

  it("denies cross-department access even when organization membership is active", async () => {
    const departmentReader = {
      listForSubjectAndOrganization: vi.fn(async () => [{
        organizationId: "org-1", departmentId: "dept-2",
        userSubject: "user-1", status: "active" as const,
      }]),
    };
    const result = await resolveDepartmentContext(
      identity, "org-1", "dept-1", "documents:read", orgReader, departmentReader,
    );
    expect(result).toEqual({ ok: false, reason: "department_not_accessible" });
  });

  it("denies invited, suspended and removed department memberships", async () => {
    for (const status of ["invited", "suspended", "removed"] as const) {
      const departmentReader = {
        listForSubjectAndOrganization: vi.fn(async () => [{
          organizationId: "org-1", departmentId: "dept-1",
          userSubject: "user-1", status,
        }]),
      };
      const result = await resolveDepartmentContext(
        identity, "org-1", "dept-1", "documents:read", orgReader, departmentReader,
      );
      expect(result).toEqual({ ok: false, reason: "department_not_accessible" });
    }
  });

  it("denies a user from another organization", async () => {
    const departmentReader = {
      listForSubjectAndOrganization: vi.fn(async () => [{
        organizationId: "org-1", departmentId: "dept-1",
        userSubject: "user-1", status: "active" as const,
      }]),
    };
    const result = await resolveDepartmentContext(
      identity, "org-2", "dept-1", "documents:read",
      { listForSubject: async () => orgMemberships }, departmentReader,
    );
    expect(result).toEqual({ ok: false, reason: "organization_not_accessible" });
  });

  it("does not grant department administration to a professional", async () => {
    const departmentReader = {
      listForSubjectAndOrganization: vi.fn(async () => [{
        organizationId: "org-1", departmentId: "dept-1",
        userSubject: "user-1", status: "active" as const,
      }]),
    };
    const result = await resolveDepartmentContext(
      identity, "org-1", "dept-1", "departments:manage", orgReader, departmentReader,
    );
    expect(result).toEqual({ ok: false, reason: "permission_denied" });
  });

  it("fails closed when either membership lookup fails", async () => {
    const departmentReader = {
      listForSubjectAndOrganization: vi.fn(async () => []),
    };
    const result = await resolveDepartmentContext(
      identity, "org-1", "dept-1", "documents:read",
      { listForSubject: async () => { throw new Error("db unavailable"); } },
      departmentReader,
    );
    expect(result).toEqual({ ok: false, reason: "membership_lookup_failed" });
  });
});
