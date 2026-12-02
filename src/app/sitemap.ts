import { APP_URL } from "@/app/seo";
import { TOUR_TYPE_PAGES } from "@/lib/tour-type-pages";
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
    ...TOUR_TYPE_PAGES.map((page) => ({
      url: `${APP_URL}/touren/${page.slug}`,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];
}
