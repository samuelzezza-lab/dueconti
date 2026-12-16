import { authorizeMedora, type MedoraPermission, type MedoraPrincipal, type MedoraRole } from "./authorization";

export type VerifiedIdentity = { subject: string };
export type MembershipRecord = { organizationId: string; role: MedoraRole; status: "active" | "invited" | "suspended" | "removed" };
export type MembershipReader = { listForSubject(subject: string): Promise<MembershipRecord[]> };

export type MedoraRequestContext =
  | { ok: true; principal: MedoraPrincipal }
  | { ok: false; reason: "unauthenticated" | "no_active_membership" | "organization_not_accessible" | "permission_denied" };

/** Resolve tenant context from verified identity and server-side memberships. */
export async function resolveMedoraRequestContext(
  identity: VerifiedIdentity | null,
  requestedOrganizationId: string | null,
  permission: MedoraPermission,
  memberships: MembershipReader,
): Promise<MedoraRequestContext> {
  if (!identity || typeof identity.subject !== "string" || !identity.subject.trim()) {
    return { ok: false, reason: "unauthenticated" };
  }
  const records = await memberships.listForSubject(identity.subject);
  const active = records.filter((record) => record.status === "active");
  if (active.length === 0) return { ok: false, reason: "no_active_membership" };
  const selected = requestedOrganizationId
    ? active.find((record) => record.organizationId === requestedOrganizationId)
    : active.length === 1 ? active[0] : undefined;
  if (!selected) return { ok: false, reason: "organization_not_accessible" };
  const principal: MedoraPrincipal = {
    subject: identity.subject, organizationId: selected.organizationId,
    role: selected.role, membershipActive: true,
  };
  const authorization = authorizeMedora(principal, selected.organizationId, permission);
  if (!authorization.allowed) return { ok: false, reason: "permission_denied" };
  return { ok: true, principal };
}