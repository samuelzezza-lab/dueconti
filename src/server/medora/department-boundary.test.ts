import { describe, expect, it, vi } from "vitest";
import { canAccessMedoraResourceDepartment, requireMedoraResourceDepartmentAccess } from "./department-boundary";

function adminRpc(data: unknown, error: unknown = null) {
  return { rpc: vi.fn().mockResolvedValue({ data, error }) } as never;
}

describe("service-role department boundary", () => {
  it("allows only an explicit positive database decision", async () => {
    const admin = adminRpc(true);
    await expect(canAccessMedoraResourceDepartment(admin, "org-1", "dept-1", "user-1")).resolves.toBe(true);
  });

  it("denies missing, false, malformed and failed decisions", async () => {
    for (const [data, error] of [[false, null], [null, null], [true, new Error("rpc unavailable")]] as const) {
      const admin = adminRpc(data, error);
      await expect(canAccessMedoraResourceDepartment(admin, "org-1", "dept-1", "user-1")).resolves.toBe(false);
    }
  });

  it("rejects incomplete identity before calling the database", async () => {
    const admin = { rpc: vi.fn() } as never;
    await expect(canAccessMedoraResourceDepartment(admin, "", "dept-1", "user-1")).resolves.toBe(false);
    await expect(canAccessMedoraResourceDepartment(admin, "org-1", null, "")).resolves.toBe(false);
    expect((admin as unknown as { rpc: ReturnType<typeof vi.fn> }).rpc).not.toHaveBeenCalled();
  });

  it("returns an explicit denial for a protected resource", async () => {
    await expect(requireMedoraResourceDepartmentAccess(adminRpc(false), "org-1", null, "user-1"))
      .resolves.toEqual({ allowed: false });
    await expect(requireMedoraResourceDepartmentAccess(adminRpc(true), "org-1", "dept-1", "user-1"))
      .resolves.toEqual({ allowed: true });
  });
});
