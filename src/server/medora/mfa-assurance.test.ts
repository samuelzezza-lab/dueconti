import { describe, expect, it, vi } from "vitest";
import { extractVerifiedMedoraAssuranceLevel, requireMedoraMfaForOrganization } from "./mfa-assurance";

function token(payload: Record<string, unknown>) {
  const encode = (value: string) => Buffer.from(value).toString("base64url");
  return `${encode(JSON.stringify({ alg: "HS256", typ: "JWT" }))}.${encode(JSON.stringify(payload))}.signature`;
}

function organizationClient(data: unknown, error: unknown = null) {
  const maybeSingle = vi.fn().mockResolvedValue({ data, error });
  const eq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  return { from, select, eq, maybeSingle } as const;
}

describe("Medora MFA assurance", () => {
  it("extracts aal2 only for the expected subject", () => {
    expect(extractVerifiedMedoraAssuranceLevel(token({ sub: "user-1", aal: "aal2" }), "user-1")).toBe("aal2");
    expect(extractVerifiedMedoraAssuranceLevel(token({ sub: "user-2", aal: "aal2" }), "user-1")).toBeNull();
    expect(extractVerifiedMedoraAssuranceLevel(token({ sub: "user-1", aal: "aal1" }), "user-1")).toBe("aal1");
  });

  it("rejects malformed or incomplete tokens", () => {
    expect(extractVerifiedMedoraAssuranceLevel("not-a-jwt", "user-1")).toBeNull();
    expect(extractVerifiedMedoraAssuranceLevel(token({ sub: "user-1" }), "user-1")).toBeNull();
  });

  it("allows organization-wide tenants when MFA is not required", async () => {
    const client = organizationClient({ access_scope: "organization", mfa_required: false });
    await expect(requireMedoraMfaForOrganization(client as never, "org-1", "user-1", token({ sub: "user-1", aal: "aal1" }))).resolves.toBe(true);
  });

  it("requires aal2 when the organization enables MFA", async () => {
    const client = organizationClient({ access_scope: "organization", mfa_required: true });
    await expect(requireMedoraMfaForOrganization(client as never, "org-1", "user-1", token({ sub: "user-1", aal: "aal1" }))).resolves.toBe(false);
    await expect(requireMedoraMfaForOrganization(client as never, "org-1", "user-1", token({ sub: "user-1", aal: "aal2" }))).resolves.toBe(true);
  });

  it("always requires aal2 for department-scoped tenants", async () => {
    const client = organizationClient({ access_scope: "department", mfa_required: false });
    await expect(requireMedoraMfaForOrganization(client as never, "org-1", "user-1", token({ sub: "user-1", aal: "aal1" }))).resolves.toBe(false);
    await expect(requireMedoraMfaForOrganization(client as never, "org-1", "user-1", token({ sub: "user-1", aal: "aal2" }))).resolves.toBe(true);
  });

  it("fails closed when the organization cannot be verified", async () => {
    const missing = organizationClient(null);
    const failed = organizationClient(null, new Error("database unavailable"));
    await expect(requireMedoraMfaForOrganization(missing as never, "org-1", "user-1", token({ sub: "user-1", aal: "aal2" }))).resolves.toBe(false);
    await expect(requireMedoraMfaForOrganization(failed as never, "org-1", "user-1", token({ sub: "user-1", aal: "aal2" }))).resolves.toBe(false);
    const incomplete = organizationClient({ access_scope: "department", mfa_required: true });
    await expect(requireMedoraMfaForOrganization(incomplete as never, "", "user-1", "bad")).resolves.toBe(false);
  });
});
