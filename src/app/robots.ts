import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/console", "/admin", "/ticket"] }], sitemap: "https://prezzospesa.it/sitemap.xml" };
}
