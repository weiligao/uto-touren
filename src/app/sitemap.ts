import { absoluteUrl, languageAlternates } from "@/app/seo";
import { localePath } from "@/lib/i18n";
import { TOUR_TYPE_PAGES, tourTypePath } from "@/lib/tour-type-pages";
import type { MetadataRoute } from "next";

/** A page in both languages: one entry per language, each listing both as alternates. */
function bilingual(
  germanPath: string,
  entry: Omit<MetadataRoute.Sitemap[number], "url">,
  englishPath = localePath("en", germanPath),
): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    Object.entries(languageAlternates(germanPath, englishPath)).map(([lang, path]) => [lang, absoluteUrl(path)]),
  );
  return [germanPath, englishPath].map((path) => ({ ...entry, url: absoluteUrl(path), alternates: { languages } }));
}

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...bilingual("/", { changeFrequency: "daily", priority: 1 }),
    ...bilingual("/mcp", { changeFrequency: "monthly", priority: 0.5 }),
    ...TOUR_TYPE_PAGES.flatMap((page) =>
      bilingual(tourTypePath("de", page), { changeFrequency: "daily", priority: 0.8 }, tourTypePath("en", page)),
    ),
  ];
}
