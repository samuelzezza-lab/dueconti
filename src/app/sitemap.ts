import type { MetadataRoute } from "next";
import { guides } from "@/lib/guides";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://prezzospesa.it";
  const now = new Date();
  return [
    { url: base, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: base + "/chi-siamo", lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: base + "/fonti", lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: base + "/guide", lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: base + "/privacy", lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: base + "/termini", lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    ...guides.map((guide) => ({
      url: base + "/guide/" + guide.slug,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.65,
    })),
  ];
}
