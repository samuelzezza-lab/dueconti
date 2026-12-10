import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://prezzospesa.it";
  return [ "", "/security", "/privacy" ].map((path) => ({ url: base + path, lastModified: new Date(), changeFrequency: "monthly", priority: path === "" ? 1 : 0.4 }));
}
