import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://prezzospesa.it";
  return [{ url: base, lastModified: new Date(), changeFrequency: "weekly", priority: 1 }];
}
