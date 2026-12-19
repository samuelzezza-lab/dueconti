import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";
import nextConfig from "../next.config";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Sanità360 public metadata URLs", () => {
  it("does not publish a sitemap URL when no production domain is configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("SANITA360_PRODUCTION_URL", "");

    expect(robots().sitemap).toBeUndefined();
    expect(sitemap()).toEqual([]);
  });

  it("builds robots and sitemap URLs from the configured Sanità360 production domain", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("SANITA360_PRODUCTION_URL", "https://sanita360.example");

    expect(robots().sitemap).toBe("https://sanita360.example/sitemap.xml");
    expect(sitemap().map((entry) => entry.url)).toEqual([
      "https://sanita360.example/",
      "https://sanita360.example/privacy",
      "https://sanita360.example/termini",
    ]);
  });

  it("rejects non-HTTPS and malformed public site URLs", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://legacy.invalid");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubEnv("SANITA360_PRODUCTION_URL", "");

    expect(robots().sitemap).toBeUndefined();
    expect(sitemap()).toEqual([]);
  });
});


describe("Sanità360 legacy route containment", () => {
  it("keeps retired product routes redirected without intercepting patient QR or APIs", async () => {
    const redirects = await nextConfig.redirects?.() ?? [];
    const sources = new Set(redirects.map((rule) => rule.source));

    for (const route of [
      "/prezzi/:path*",
      "/quiz-universitari/:path*",
      "/cittadino/:path*",
      "/aziende/:path*",
      "/radar/:path*",
      "/settori/:path*",
      "/professionisti/:path*",
    ]) {
      expect(sources.has(route), route).toBe(true);
    }

    expect(sources.has("/patient/qr/:path*")).toBe(false);
    expect([...sources].some((route) => route.startsWith("/api/"))).toBe(false);
  });
});

describe("Sanità360 legal page identity", () => {
  it("uses the current product name on every public legal page", () => {
    const pages = [
      "../src/app/privacy/page.tsx",
      "../src/app/termini/page.tsx",
      "../src/app/cookie/page.tsx",
    ];
    for (const page of pages) {
      const source = readFileSync(new URL(page, import.meta.url), "utf8");
      expect(source).toContain("SANITÀ360");
      expect(source).not.toContain("WORKPILOT AI");
    }
  });
});
