import type { MetadataRoute } from "next";
import { guides } from "@/lib/guides";

export default function sitemap(): MetadataRoute.Sitemap {
  const configuredBase = process.env.NEXT_PUBLIC_SITE_URL;
  const base = configuredBase && /^https:\/\/[a-z0-9.-]+$/i.test(configuredBase)
    ? configuredBase.replace(/\/$/, "")
    : "https://prezzospesa.it";

  const staticPaths = ["/", "/chi-siamo", "/fonti", "/privacy", "/termini", "/guide", "/monitora-prezzi"];
  const staticEntries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: new URL(path, base).toString(),
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : path === "/guide" ? 0.7 : 0.4,
  }));

  const guideEntries: MetadataRoute.Sitemap = guides.map((guide) => ({
    url: new URL("/guide/" + encodeURIComponent(guide.slug), base).toString(),
    changeFrequency: "monthly",
    priority: 0.55,
  }));

  return [...staticEntries, ...guideEntries];
}
