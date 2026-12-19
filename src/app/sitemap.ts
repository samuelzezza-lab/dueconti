import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const configuredBase = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || process.env.SANITA360_PRODUCTION_URL;
  if (!configuredBase || !/^https:\/\/[a-z0-9.-]+$/i.test(configuredBase)) return [];

  const base = configuredBase.replace(/\/$/, "");
  return ["/", "/privacy", "/termini"].map((path) => ({
    url: new URL(path, base).toString(),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.4,
  }));
}
