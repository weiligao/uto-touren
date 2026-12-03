import { absoluteUrl, languageAlternates } from "@/app/seo";
import { localePath, type Locale } from "@/lib/i18n";
import { TOUR_TYPE_PAGES } from "@/lib/tour-type-pages";
import type { MetadataRoute } from "next";

/** A page in both languages: one entry per language, each listing both as alternates. */
function bilingual(germanPath: string, entry: Omit<MetadataRoute.Sitemap[number], "url">): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(
    Object.entries(languageAlternates(germanPath)).map(([lang, path]) => [lang, absoluteUrl(path)]),
  );
  return (["de", "en"] as const satisfies readonly Locale[]).map((locale) => ({
    ...entry,
    url: absoluteUrl(localePath(locale, germanPath)),
    alternates: { languages },
  }));
}

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...bilingual("/", { changeFrequency: "daily", priority: 1 }),
    // German only (an English version follows).
    { url: absoluteUrl("/mcp"), changeFrequency: "monthly", priority: 0.5 },
    ...TOUR_TYPE_PAGES.flatMap((page) =>
      bilingual(`/touren/${page.slug}`, { changeFrequency: "daily", priority: 0.8 }),
    ),
  ];
}
