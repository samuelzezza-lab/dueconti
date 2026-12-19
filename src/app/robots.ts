import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const configuredBase = process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || process.env.SANITA360_PRODUCTION_URL;
  const sitemap = configuredBase && /^https:\/\/[a-z0-9.-]+$/i.test(configuredBase)
    ? new URL("/sitemap.xml", configuredBase).toString()
    : undefined;

  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/api/", "/admin", "/console", "/p/"] }],
    ...(sitemap ? { sitemap } : {}),
  };
}
