import { describe, expect, it } from "vitest";
import { authorizeOperatorAction, sha256Payload } from "../src/lib/operator/approval";

describe("approval binding", () => {
  const payload = { amountCents: 25000, recipient: "supplier-1", currency: "EUR" };
  it("hashes objects independent of key order", async () => {
    expect(await sha256Payload(payload)).toBe(await sha256Payload({ currency: "EUR", recipient: "supplier-1", amountCents: 25000 }));
  });
  it("denies approval reused for a changed payload", async () => {
    const approval = { id: "ap-1", workspaceId: "ws-1", action: "place_order" as const, payloadSha256: await sha256Payload(payload), status: "approved" as const, expiresAt: "2030-01-01T00:00:00.000Z" };
    const result = await authorizeOperatorAction({ workspaceId: "ws-1", verifiedWorkspaceId: "ws-1", role: "owner", action: "place_order", payload: { ...payload, amountCents: 26000 }, approval, now: new Date("2026-12-14T00:00:00Z") });
    expect(result).toMatchObject({ allowed: false, requiresApproval: true });
  });
  it("denies approval from another tenant or expired approval", async () => {
    const approval = { id: "ap-1", workspaceId: "other", action: "send_message" as const, payloadSha256: await sha256Payload(payload), status: "approved" as const, expiresAt: "2020-01-01T00:00:00.000Z" };
    const result = await authorizeOperatorAction({ workspaceId: "ws-1", verifiedWorkspaceId: "ws-1", role: "owner", action: "send_message", payload, approval, now: new Date("2026-12-14T00:00:00Z") });
    expect(result.allowed).toBe(false);
  });
  it("allows exact, unexpired, tenant-matched approval only", async () => {
    const approval = { id: "ap-1", workspaceId: "ws-1", action: "place_order" as const, payloadSha256: await sha256Payload(payload), status: "approved" as const, expiresAt: "2030-01-01T00:00:00.000Z" };
    const result = await authorizeOperatorAction({ workspaceId: "ws-1", verifiedWorkspaceId: "ws-1", role: "owner", action: "place_order", payload, approval, now: new Date("2026-12-14T00:00:00Z") });
    expect(result.allowed).toBe(true);
  });
});
