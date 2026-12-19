import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

describe("Sanità360 legacy route isolation", () => {
  it("redirects retired multi-sector guide pages to the healthcare workspace", async () => {
    const redirects = await nextConfig.redirects?.();
    expect(redirects?.some((redirect) => redirect.source === "/guide/:path*" && redirect.destination === "/")).toBe(true);
    expect(redirects?.some((redirect) => redirect.source === "/guida/:path*" && redirect.destination === "/")).toBe(true);
  });

  it("keeps the legal pages and patient QR entry point outside legacy redirects", async () => {
    const redirects = await nextConfig.redirects?.();
    const sources = redirects?.map((redirect) => redirect.source) ?? [];
    expect(sources).not.toContain("/privacy/:path*");
    expect(sources).not.toContain("/termini/:path*");
    expect(sources).not.toContain("/cookie/:path*");
    expect(sources).not.toContain("/patient/qr/:path*");
  });

  it("redirects retired product areas instead of exposing unrelated content", async () => {
    const redirects = await nextConfig.redirects?.();
    const retired = ["prezzi", "quiz-universitari", "radar", "settori", "professionisti", "chi-siamo"];
    for (const path of retired) {
      expect(redirects?.some((redirect) => redirect.source === `/${path}/:path*` && redirect.destination === "/")).toBe(true);
    }
  });
});
