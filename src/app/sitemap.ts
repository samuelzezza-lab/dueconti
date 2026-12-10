import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://prezzospesa.it";
  const pages = ["", "/chi-siamo", "/come-funziona", "/guide", "/fonti", "/privacy"];
  return pages.map((path, index) => ({
    url: base + path,
    lastModified: new Date(),
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: index === 0 ? 1 : 0.6,
  }));
}
