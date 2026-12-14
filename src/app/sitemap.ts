import type { MetadataRoute } from "next";
import { guides } from "@/lib/guides";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://prezzospesa.it";
  const staticPaths = ["/", "/chi-siamo", "/fonti", "/privacy", "/termini", "/guide"];
  const staticEntries = staticPaths.map((path) => ({
    url: new URL(path, base).toString(),
    lastModified: new Date(),
    changeFrequency: path === "/" ? "weekly" as const : "monthly" as const,
    priority: path === "/" ? 1 : path === "/guide" ? 0.7 : 0.4,
  }));
  const guideEntries = guides.map((guide) => ({
    url: new URL("/guide/" + guide.slug, base).toString(),
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.55,
  }));
  return [...staticEntries, ...guideEntries];
}
