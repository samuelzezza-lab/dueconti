import type { MedoraPermission, MedoraPrincipal, MedoraRole } from "./authorization";
import { authorizeMedora } from "./authorization";
import type { MembershipRecord, VerifiedIdentity } from "./request-context";

export type DepartmentMembershipRecord = {
  organizationId: string;
  departmentId: string;
  userSubject: string;
  status: "active" | "invited" | "suspended" | "removed";
};

export type DepartmentMembershipReader = {
  listForSubjectAndOrganization(subject: string, organizationId: string): Promise<DepartmentMembershipRecord[]>;
};

export type EnterpriseDepartmentContext =
  | { ok: true; principal: MedoraPrincipal; departmentId: string }
  | { ok: false; reason: "unauthenticated" | "organization_not_accessible" | "department_not_accessible" | "permission_denied" | "membership_lookup_failed" };

/**
 * Resolve a department-scoped principal from verified identity and database
 * memberships. It deliberately does not fall back to organization-wide access.
 * Call this before any department-scoped read/write and still enforce RLS.
 */
export async function resolveDepartmentContext(
  identity: VerifiedIdentity | null,
  organizationId: string,
  departmentId: string,
  permission: MedoraPermission,
  organizationMemberships: { listForSubject(subject: string): Promise<MembershipRecord[]> },
  departmentMemberships: DepartmentMembershipReader,
): Promise<EnterpriseDepartmentContext> {
  if (!identity || typeof identity.subject !== "string" || !identity.subject.trim()) {
    return { ok: false, reason: "unauthenticated" };
  }
  if (!organizationId.trim() || !departmentId.trim()) {
    return { ok: false, reason: "department_not_accessible" };
  }

  let orgRecords: MembershipRecord[];
  let departmentRecords: DepartmentMembershipRecord[];
  try {
    [orgRecords, departmentRecords] = await Promise.all([
      organizationMemberships.listForSubject(identity.subject),
      departmentMemberships.listForSubjectAndOrganization(identity.subject, organizationId),
    ]);
  } catch {
    return { ok: false, reason: "membership_lookup_failed" };
  }
  const membership = orgRecords.find((item) =>
    item.organizationId === organizationId && item.status === "active"
  );
  if (!membership) return { ok: false, reason: "organization_not_accessible" };

  const departmentMembership = departmentRecords.some((item) =>
    item.organizationId === organizationId &&
    item.departmentId === departmentId &&
    item.userSubject === identity.subject &&
    item.status === "active"
  );
  if (!departmentMembership) return { ok: false, reason: "department_not_accessible" };

  const principal: MedoraPrincipal = {
    subject: identity.subject,
    organizationId,
    role: membership.role as MedoraRole,
    membershipActive: true,
  };
  if (!authorizeMedora(principal, organizationId, permission).allowed) {
    return { ok: false, reason: "permission_denied" };
  }
  return { ok: true, principal, departmentId };
}
