import { APP_URL } from "@/app/seo";
import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: APP_URL,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${APP_URL}/mcp`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}
