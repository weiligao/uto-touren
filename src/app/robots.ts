import { APP_URL } from "@/app/seo";
import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${APP_URL}/sitemap.xml`,
  };
}
