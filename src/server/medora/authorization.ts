export const medoraRoles = ["owner", "admin", "professional", "assistant", "read_only"] as const;
export type MedoraRole = (typeof medoraRoles)[number];

export type MedoraPermission =
  | "appointments:read" | "appointments:write"
  | "documents:read" | "documents:upload" | "documents:delete" | "documents:patient_pdf"
  | "qr:create" | "team:read" | "team:manage" | "settings:manage"
  | "organization:manage" | "departments:read" | "departments:manage"
  | "audit:read" | "audit:export" | "security:manage" | "identity:manage";

export type MedoraPrincipal = {
  /** Immutable subject from a verified identity-provider token. */
  subject: string;
  /** Organization selected and authorized server-side, never trusted from request JSON. */
  organizationId: string;
  role: MedoraRole;
  membershipActive: boolean;
};

const rolePermissions: Record<MedoraRole, ReadonlySet<MedoraPermission>> = {
  owner: new Set([
    "appointments:read", "appointments:write",
    "documents:read", "documents:upload", "documents:delete", "documents:patient_pdf",
    "qr:create", "team:read", "team:manage", "settings:manage",
    "organization:manage", "departments:read", "departments:manage",
    "audit:read", "audit:export", "security:manage", "identity:manage",
  ]),
  admin: new Set([
    "appointments:read", "appointments:write",
    "documents:read", "documents:upload", "documents:delete", "documents:patient_pdf",
    "qr:create", "team:read", "team:manage", "settings:manage",
    "departments:read", "departments:manage", "audit:read",
  ]),
  professional: new Set([
    "appointments:read", "appointments:write",
    "documents:read", "documents:upload", "documents:delete", "documents:patient_pdf",
    "qr:create", "team:read", "departments:read",
  ]),
  assistant: new Set([
    "appointments:read", "appointments:write",
    "documents:read", "documents:upload", "team:read", "departments:read",
  ]),
  read_only: new Set([
    "appointments:read", "documents:read", "team:read", "departments:read",
  ]),
};

export type AuthorizationResult =
  | { allowed: true }
  | { allowed: false; reason: "inactive_membership" | "organization_mismatch" | "permission_denied" };

/**
 * Pure authorization decision. Call only with a principal built from a
 * cryptographically verified session and an organization membership lookup.
 * Database row-level security must independently enforce tenant isolation.
 */
export function authorizeMedora(
  principal: MedoraPrincipal,
  requestedOrganizationId: string,
  permission: MedoraPermission,
): AuthorizationResult {
  if (principal.membershipActive !== true) return { allowed: false, reason: "inactive_membership" };
  if (
    typeof principal.subject !== "string" ||
    principal.subject.trim().length === 0 ||
    typeof principal.organizationId !== "string" ||
    principal.organizationId.trim().length === 0 ||
    typeof requestedOrganizationId !== "string" ||
    principal.organizationId !== requestedOrganizationId
  ) {
    return { allowed: false, reason: "organization_mismatch" };
  }
  const permissions = rolePermissions[principal.role];
  if (!permissions || !permissions.has(permission)) {
    return { allowed: false, reason: "permission_denied" };
  }
  return { allowed: true };
}

/** Only an owner may assign or change the owner role. */
export function canAssignMedoraRole(actorRole: MedoraRole, targetRole: MedoraRole): boolean {
  if (!medoraRoles.includes(actorRole) || !medoraRoles.includes(targetRole)) return false;
  if (targetRole === "owner") return actorRole === "owner";
  return actorRole === "owner" || actorRole === "admin";
}
