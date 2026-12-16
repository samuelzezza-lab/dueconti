import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const configuredBase = process.env.NEXT_PUBLIC_SITE_URL;
  const base = configuredBase && /^https:\/\/[a-z0-9.-]+$/i.test(configuredBase)
    ? configuredBase.replace(/\/$/, "")
    : "https://prezzospesa.it";

  return ["/", "/privacy", "/termini"].map((path) => ({
    url: new URL(path, base).toString(),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.4,
  }));
}
