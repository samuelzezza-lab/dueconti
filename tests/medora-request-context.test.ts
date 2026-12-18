import { describe, expect, it, vi } from "vitest";
import { resolveMedoraRequestContext, type MembershipRecord } from "../src/server/medora/request-context";

const user = { subject: "idp|user-1" };
const membership = (
  organizationId: string,
  role: MembershipRecord["role"] = "professional",
  status: MembershipRecord["status"] = "active",
): MembershipRecord => ({ organizationId, role, status });

function reader(records: MembershipRecord[]) {
  return { listForSubject: vi.fn().mockResolvedValue(records) };
}

describe("Sanità360 request tenant context", () => {
  it("rejects a missing identity before querying memberships", async () => {
    const memberships = reader([membership("studio-a")]);
    await expect(resolveMedoraRequestContext(null, "studio-a", "documents:read", memberships))
      .resolves.toEqual({ ok: false, reason: "unauthenticated" });
    expect(memberships.listForSubject).not.toHaveBeenCalled();
  });

  it("rejects an empty or whitespace-only subject", async () => {
    const memberships = reader([]);
    await expect(resolveMedoraRequestContext({ subject: "  " }, "studio-a", "documents:read", memberships))
      .resolves.toEqual({ ok: false, reason: "unauthenticated" });
    expect(memberships.listForSubject).not.toHaveBeenCalled();
  });

  it("queries memberships only for the verified subject", async () => {
    const memberships = reader([membership("studio-a")]);
    await resolveMedoraRequestContext(user, "studio-a", "documents:read", memberships);
    expect(memberships.listForSubject).toHaveBeenCalledWith("idp|user-1");
    expect(memberships.listForSubject).toHaveBeenCalledTimes(1);
  });

  it("rejects users with no active memberships", async () => {
    const memberships = reader([
      membership("studio-a", "professional", "invited"),
      membership("studio-b", "admin", "suspended"),
      membership("studio-c", "owner", "removed"),
    ]);
    await expect(resolveMedoraRequestContext(user, null, "documents:read", memberships))
      .resolves.toEqual({ ok: false, reason: "no_active_membership" });
  });

  it("automatically selects the only active studio", async () => {
    const memberships = reader([
      membership("studio-a", "professional"),
      membership("studio-b", "admin", "suspended"),
    ]);
    await expect(resolveMedoraRequestContext(user, null, "documents:upload", memberships))
      .resolves.toEqual({
        ok: true,
        principal: {
          subject: "idp|user-1",
          organizationId: "studio-a",
          role: "professional",
          membershipActive: true,
        },
      });
  });

  it("requires an explicit studio when multiple active memberships exist", async () => {
    const memberships = reader([membership("studio-a"), membership("studio-b", "admin")]);
    await expect(resolveMedoraRequestContext(user, null, "documents:read", memberships))
      .resolves.toEqual({ ok: false, reason: "organization_not_accessible" });
  });

  it("allows selection of one of the caller's active studios", async () => {
    const memberships = reader([membership("studio-a"), membership("studio-b", "admin")]);
    const result = await resolveMedoraRequestContext(user, "studio-b", "settings:manage", memberships);
    expect(result).toEqual({
      ok: true,
      principal: {
        subject: "idp|user-1",
        organizationId: "studio-b",
        role: "admin",
        membershipActive: true,
      },
    });
  });

  it("rejects a studio that is not in the caller's active memberships", async () => {
    const memberships = reader([membership("studio-a")]);
    await expect(resolveMedoraRequestContext(user, "studio-other", "documents:read", memberships))
      .resolves.toEqual({ ok: false, reason: "organization_not_accessible" });
  });

  it("does not allow an invited membership to select a studio", async () => {
    const memberships = reader([membership("studio-a", "owner", "invited")]);
    await expect(resolveMedoraRequestContext(user, "studio-a", "settings:manage", memberships))
      .resolves.toEqual({ ok: false, reason: "no_active_membership" });
  });

  it("enforces role permissions after tenant membership is resolved", async () => {
    const memberships = reader([membership("studio-a", "assistant")]);
    await expect(resolveMedoraRequestContext(user, "studio-a", "settings:manage", memberships))
      .resolves.toEqual({ ok: false, reason: "permission_denied" });
  });

  it("does not silently fall back to another studio after an invalid selection", async () => {
    const memberships = reader([membership("studio-a"), membership("studio-b", "admin")]);
    await expect(resolveMedoraRequestContext(user, "studio-mistyped", "documents:read", memberships))
      .resolves.toEqual({ ok: false, reason: "organization_not_accessible" });
  });

  it("fails closed by propagating membership database failures", async () => {
    const memberships = { listForSubject: vi.fn().mockRejectedValue(new Error("database unavailable")) };
    await expect(resolveMedoraRequestContext(user, "studio-a", "documents:read", memberships))
      .rejects.toThrow("database unavailable");
  });
  it("fails closed when the membership record contains an unknown runtime role", async () => {
    const memberships = reader([
      { organizationId: "studio-a", role: "superuser" as MembershipRecord["role"], status: "active" },
    ]);
    await expect(resolveMedoraRequestContext(user, "studio-a", "documents:read", memberships))
      .resolves.toEqual({ ok: false, reason: "permission_denied" });
  });

});
