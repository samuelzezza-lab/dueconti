import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd());
const route = readFileSync(join(root, "src/app/api/medora/team-invitations/route.ts"), "utf8");
const invitationSchema = readFileSync(join(root, "infra/medora/studio/migrations/0026_sanita360_team_invitations.sql"), "utf8");
const invitationMigration = readFileSync(join(root, "infra/medora/studio/migrations/0038_sanita360_atomic_team_invitation.sql"), "utf8");
const acceptanceMigration = readFileSync(join(root, "infra/medora/studio/migrations/20261218205000_require_active_session_for_browser_rpcs.sql"), "utf8");
const revocationMigration = readFileSync(join(root, "infra/medora/studio/migrations/0032_sanita360_atomic_invitation_revocation.sql"), "utf8");

describe("Sanità360 team invitation security contract", () => {
  it("requires a verified account, active session, organization membership, MFA and organization-wide authority", () => {
    expect(route).toContain("auth.getUser(token)");
    expect(route).toContain("email_confirmed_at");
    expect(route).toContain("isActiveMedoraAuthSession");
    expect(route).toContain('"team:manage"');
    expect(route).toContain("requireMedoraMfaForOrganization");
    expect(route).toContain("requireMedoraResourceDepartmentAccess");
    expect(route).toContain("departmentAccess.allowed");
  });

  it("does not allow self-invitation or administrator escalation by an admin", () => {
    expect(route).toContain("email === userData.user.email?.toLowerCase()");
    expect(route).toContain('role === "admin" && context.principal.role !== "owner"');
    expect(invitationMigration).toContain("IF p_role = 'admin' AND v_actor_role <> 'owner'");
  });

  it("stores only a SHA-256 digest and returns the bearer token only in the URL fragment", () => {
    expect(route).toContain('createHash("sha256").update(rawToken).digest("hex")');
    expect(route).toContain("p_token_sha256: tokenHash");
    expect(route).toContain("inviteUrl.hash = new URLSearchParams({ teamInvite: rawToken }).toString()");
    expect(invitationSchema).toContain("token_sha256 text NOT NULL UNIQUE");
    expect(invitationMigration).toContain("REVOKE ALL ON medora.team_invitations FROM PUBLIC, anon, authenticated, medora_app");
  });

  it("keeps invitation acceptance email-bound, single-use, time-limited and tied to a live session", () => {
    expect(acceptanceMigration).toContain("medora.is_active_auth_session(auth.uid(), v_session_id)");
    expect(acceptanceMigration).toContain("medora.current_session_is_valid(v_invite.organization_id)");
    expect(acceptanceMigration).toContain("v_invite.email <> v_email");
    expect(acceptanceMigration).toContain("v_invite.expires_at <= now()");
    expect(acceptanceMigration).toContain("v_invite.accepted_at IS NOT NULL");
    expect(acceptanceMigration).toContain("inviter_membership.status = 'active'");
    expect(acceptanceMigration).toContain("inviter_membership.role IN ('owner','admin')");
  });

  it("limits invitation creation and keeps create/revoke operations server-role only and audited", () => {
    expect(invitationMigration).toContain("v_pending_count >= 25");
    expect(invitationMigration).toContain("v_actor_count >= 10");
    expect(invitationMigration).toContain("TO service_role");
    expect(invitationMigration).toContain("'team_invitation_created'");
    expect(revocationMigration).toContain("TO service_role");
    expect(revocationMigration).toContain("'team_invitation_revoked'");
  });
});
