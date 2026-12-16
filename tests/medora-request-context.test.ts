import { describe, expect, it, vi } from "vitest";
import { resolveMedoraRequestContext } from "../src/server/medora/request-context";

describe("Medora request context", () => {
  const memberships = { listForSubject: vi.fn(async () => [
    { organizationId: "studio-a", role: "owner" as const, status: "active" as const },
  ]) };

  it("fails closed without verified identity", async () => {
    const result = await resolveMedoraRequestContext(null, null, "documents:read", memberships);
    expect(result).toEqual({ ok: false, reason: "unauthenticated" });
    expect(memberships.listForSubject).not.toHaveBeenCalled();
  });

  it("resolves the only active studio from server-side membership", async () => {
    const result = await resolveMedoraRequestContext({ subject: "idp|user-1" }, null, "documents:read", memberships);
    expect(result).toMatchObject({ ok: true, principal: { subject: "idp|user-1", organizationId: "studio-a", role: "owner", membershipActive: true } });
  });

  it("rejects a studio the subject does not belong to", async () => {
    const result = await resolveMedoraRequestContext({ subject: "idp|user-1" }, "studio-other", "documents:read", memberships);
    expect(result).toEqual({ ok: false, reason: "organization_not_accessible" });
  });

  it("requires explicit selection for multi-studio accounts", async () => {
    const reader = { listForSubject: async () => [
      { organizationId: "studio-a", role: "owner" as const, status: "active" as const },
      { organizationId: "studio-b", role: "assistant" as const, status: "active" as const },
    ] };
    const result = await resolveMedoraRequestContext({ subject: "idp|user-1" }, null, "documents:read", reader);
    expect(result).toEqual({ ok: false, reason: "organization_not_accessible" });
  });

  it("rejects suspended memberships", async () => {
    const reader = { listForSubject: async () => [{ organizationId: "studio-a", role: "owner" as const, status: "suspended" as const }] };
    const result = await resolveMedoraRequestContext({ subject: "idp|user-1" }, "studio-a", "documents:read", reader);
    expect(result).toEqual({ ok: false, reason: "no_active_membership" });
  });

  it("denies assistants access to settings management", async () => {
    const reader = { listForSubject: async () => [{ organizationId: "studio-a", role: "assistant" as const, status: "active" as const }] };
    const result = await resolveMedoraRequestContext({ subject: "idp|user-1" }, "studio-a", "settings:manage", reader);
    expect(result).toEqual({ ok: false, reason: "permission_denied" });
  });
});