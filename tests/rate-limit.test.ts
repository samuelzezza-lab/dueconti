import { describe, expect, it } from "vitest";
import { bestEffortRateLimit } from "../src/lib/rate-limit";

describe("bestEffortRateLimit", () => {
  it("allows requests up to the configured limit and then returns a retry delay", () => {
    const request = () => new Request("https://prezzospesa.it/api/assist", {
      headers: { "cf-connecting-ip": "192.0.2.77" }
    });
    expect(bestEffortRateLimit(request(), "test-limit", 2, 60_000).allowed).toBe(true);
    expect(bestEffortRateLimit(request(), "test-limit", 2, 60_000).allowed).toBe(true);
    const blocked = bestEffortRateLimit(request(), "test-limit", 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
  });
});
