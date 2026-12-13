import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://prezzospesa.it";
  const routes = ["", "/selezioni", "/registro-ai", "/controlli", "/esportazioni", "/guida", "/fonti", "/piani", "/privacy", "/termini"];
  return routes.map((route, index) => ({
    url: base + route,
    lastModified: new Date(),
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: index === 0 ? 1 : 0.6
  }));
}
