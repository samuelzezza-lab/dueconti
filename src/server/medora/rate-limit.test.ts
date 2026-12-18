import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  consumeMedoraRateLimit,
  hashMedoraRateLimitIdentifier,
} from "./rate-limit";

describe("organization AI rate-limit guard", () => {
  const secret = "server-only-rate-limit-secret-with-more-than-32-characters";
  const organizationKey = "organization-uuid:daily-ai";

  it("stores only an HMAC of the organization identifier", () => {
    const hash = hashMedoraRateLimitIdentifier(secret, organizationKey);

    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toContain(organizationKey);
    expect(hashMedoraRateLimitIdentifier("short", organizationKey)).toBeNull();
  });

  it("uses a 24-hour organization-wide ceiling without exposing the organization ID", async () => {
    const rpc = vi.fn(async (_name: string, _args: Record<string, unknown>) => ({
      data: true,
      error: null,
    }));
    const admin = { rpc } as unknown as SupabaseClient<any, any>;

    const result = await consumeMedoraRateLimit(
      admin,
      secret,
      "professional_ai_task",
      organizationKey,
      86_400,
      500,
    );

    expect(result).toBe("allowed");
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc).toHaveBeenCalledWith("consume_request_rate_limit", {
      p_scope: "professional_ai_task",
      p_key_sha256: hashMedoraRateLimitIdentifier(secret, organizationKey),
      p_window_seconds: 86_400,
      p_limit: 500,
    });
    expect(JSON.stringify(rpc.mock.calls[0]?.[1])).not.toContain(organizationKey);
  });

  it("blocks AI when the database rate-limit check fails", async () => {
    const rpc = vi.fn(async () => ({
      data: null,
      error: new Error("database unavailable"),
    }));
    const admin = { rpc } as unknown as SupabaseClient<any, any>;

    const result = await consumeMedoraRateLimit(
      admin,
      secret,
      "professional_ai_task",
      organizationKey,
      86_400,
      500,
    );

    expect(result).toBe("unavailable");
  });

  it("blocks AI when the server-side HMAC secret is missing or too short", async () => {
    const rpc = vi.fn();
    const admin = { rpc } as unknown as SupabaseClient<any, any>;

    const result = await consumeMedoraRateLimit(
      admin,
      "short",
      "professional_ai_task",
      organizationKey,
      86_400,
      500,
    );

    expect(result).toBe("unavailable");
    expect(rpc).not.toHaveBeenCalled();
  });
});
