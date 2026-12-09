import type {MetadataRoute} from "next";
export const dynamic="force-dynamic";
export default function robots():MetadataRoute.Robots{
 const base=process.env.NEXT_PUBLIC_SITE_URL||"https://radaritalia.it";
 return {rules:[{userAgent:"*",allow:"/",disallow:["/admin/","/api/"]}],sitemap:base+"/sitemap.xml",host:base};
}
