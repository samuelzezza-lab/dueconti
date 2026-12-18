import { describe, expect, it, vi } from "vitest";
import {
  consumeMedoraRateLimit,
  hashMedoraRateLimitIdentifier,
} from "../src/server/medora/rate-limit";

const secret = "server-only-test-secret-with-at-least-32-characters";

describe("Sanità360 pseudonymous rate limits", () => {
  it("uses a keyed digest and never returns the raw identifier", () => {
    const first = hashMedoraRateLimitIdentifier(secret, "203.0.113.8");
    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(first).not.toContain("203.0.113.8");
    expect(hashMedoraRateLimitIdentifier(secret, "203.0.113.8")).toBe(first);
    expect(hashMedoraRateLimitIdentifier(secret, "203.0.113.9")).not.toBe(first);
    expect(hashMedoraRateLimitIdentifier("different-server-secret-with-at-least-32-characters", "203.0.113.8")).not.toBe(first);
    expect(hashMedoraRateLimitIdentifier(secret, "")).toBeNull();
    expect(hashMedoraRateLimitIdentifier(secret, "x".repeat(513))).toBeNull();
    expect(hashMedoraRateLimitIdentifier("short", "203.0.113.8")).toBeNull();
  });

  it("fails closed on database errors or invalid secrets", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    const admin = { rpc } as never;
    await expect(consumeMedoraRateLimit(admin, "short", "patient_qr_claim", "client", 600, 10)).resolves.toBe("unavailable");
    expect(rpc).not.toHaveBeenCalled();

    rpc.mockResolvedValue({ data: true, error: new Error("database unavailable") });
    await expect(consumeMedoraRateLimit(admin, secret, "patient_qr_claim", "client", 600, 10)).resolves.toBe("unavailable");
    rpc.mockResolvedValue({ data: null, error: null });
    await expect(consumeMedoraRateLimit(admin, secret, "patient_qr_claim", "client", 600, 10)).resolves.toBe("unavailable");
    rpc.mockResolvedValue({ data: 1, error: null });
    await expect(consumeMedoraRateLimit(admin, secret, "patient_qr_claim", "client", 600, 10)).resolves.toBe("unavailable");
  });

  it("supports the per-studio calendar OAuth connection budget", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    const admin = { rpc } as never;
    await expect(consumeMedoraRateLimit(
      admin, secret, "professional_calendar_connect", "studio-1:user-1", 3600, 5,
    )).resolves.toBe("allowed");
    expect(rpc).toHaveBeenCalledWith("consume_request_rate_limit", expect.objectContaining({
      p_scope: "professional_calendar_connect",
      p_window_seconds: 3600,
      p_limit: 5,
    }));
  });

  it("accepts only the positive result of the server-side atomic RPC", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    const admin = { rpc } as never;
    await expect(consumeMedoraRateLimit(admin, secret, "patient_qr_claim", "client", 600, 10)).resolves.toBe("allowed");
    expect(rpc).toHaveBeenCalledWith("consume_request_rate_limit", expect.objectContaining({
      p_scope: "patient_qr_claim",
      p_key_sha256: hashMedoraRateLimitIdentifier(secret, "client"),
      p_window_seconds: 600,
      p_limit: 10,
    }));
    expect(JSON.stringify(rpc.mock.calls[0][1])).not.toContain("client");
    rpc.mockResolvedValueOnce({ data: false, error: null });
    await expect(consumeMedoraRateLimit(admin, secret, "patient_qr_claim", "client", 600, 10)).resolves.toBe("limited");
  });
});
