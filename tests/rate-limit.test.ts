import { describe, expect, it } from "vitest";
import { bestEffortRateLimit } from "../src/lib/rate-limit";

describe("bestEffortRateLimit", () => {
  it("does not trust client-controlled forwarded IP headers", () => {
    const first = new Request("https://prezzospesa.it/api/assist", {
      headers: { "x-forwarded-for": "192.0.2.10" }
    });
    const second = new Request("https://prezzospesa.it/api/assist", {
      headers: { "x-forwarded-for": "198.51.100.20" }
    });
    expect(bestEffortRateLimit(first, "spoof-test-limit", 1, 60_000).allowed).toBe(true);
    expect(bestEffortRateLimit(second, "spoof-test-limit", 1, 60_000).allowed).toBe(false);
  });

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
