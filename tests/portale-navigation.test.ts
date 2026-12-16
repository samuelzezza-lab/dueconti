import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

describe("Portale Italia navigation routes", () => {
  it("keeps the practical guide index and articles accessible", async () => {
    const redirects = await nextConfig.redirects?.();
    expect(redirects?.some((redirect) => redirect.source === "/guide/:path*")).toBe(false);
  });

  it("continues redirecting the obsolete singular guide path", async () => {
    const redirects = await nextConfig.redirects?.();
    expect(redirects?.some((redirect) => redirect.source === "/guida/:path*" && redirect.destination === "/chi-siamo")).toBe(true);
  });
});
