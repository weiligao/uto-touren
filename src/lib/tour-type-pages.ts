import type { Locale } from "@/lib/i18n/locale";

/**
 * Landing pages per tour type, so searches like "SAC Uto Skitouren" find a page about
 * exactly that. Each page lists the upcoming tours of its types. Each language has its
 * own path (see tourTypePath). Slugs are public URLs: changing one breaks links and
 * search results.
 */
export interface TourTypePage {
  /** The page's key in code, and its English path: /en/tours/<slug>. */
  slug: string;
  /** Its German path: /touren/<germanSlug>. */
  germanSlug: string;
  /** Tour type codes from TOUR_TYPES. */
  types: readonly string[];
  /** Plural name used in the heading, e.g. "Skitouren". */
  name: string;
  /** One sentence shown under the heading and used in the meta description. */
  intro: string;
}

/** Sorted by name: the footer lists the pages in this order. */
export const TOUR_TYPE_PAGES: readonly TourTypePage[] = [
  {
    slug: "alpine-hikes",
    germanSlug: "alpinwandern",
    types: ["Aw"],
    name: "Alpinwanderungen",
    intro: "Ausgeschriebene Alpinwanderungen der SAC-Sektion Uto im anspruchsvollen Gelände (T4 bis T6).",
  },
  {
    slug: "ice-climbing-tours",
    germanSlug: "eisklettern",
    types: ["Ek"],
    name: "Eiskletteranlässe",
    intro: "Ausgeschriebene Eiskletteranlässe der SAC-Sektion Uto.",
  },
  {
    slug: "high-alpine-tours",
    germanSlug: "hochtouren",
    types: ["Ht"],
    name: "Hochtouren",
    intro: "Ausgeschriebene Hochtouren der SAC-Sektion Uto auf Gletscher, Firn und Fels.",
  },
  {
    slug: "youth-tours",
    germanSlug: "jugend",
    types: ["JS", "JH", "JK", "JB", "JE", "JX"],
    name: "Jugendtouren",
    intro:
      "Ausgeschriebene Touren und Anlässe der Jugend der SAC-Sektion Uto: Skitouren, Hochtouren, Klettern, Bouldern und mehr.",
  },
  {
    slug: "via-ferrata-tours",
    germanSlug: "klettersteige",
    types: ["Ks"],
    name: "Klettersteigtouren",
    intro: "Ausgeschriebene Klettersteigtouren der SAC-Sektion Uto.",
  },
  {
    slug: "climbing-tours",
    germanSlug: "klettern",
    types: ["Sp", "Ak"],
    name: "Klettertouren",
    intro: "Ausgeschriebene Kletteranlässe der SAC-Sektion Uto: Sport- und Plaisirklettern sowie Alpinklettern.",
  },
  {
    slug: "mountain-bike-tours",
    germanSlug: "mountainbike",
    types: ["Mb"],
    name: "Mountainbiketouren",
    intro: "Ausgeschriebene Mountainbiketouren der SAC-Sektion Uto.",
  },
  {
    slug: "snowshoe-tours",
    germanSlug: "schneeschuhtouren",
    types: ["Ss"],
    name: "Schneeschuhtouren",
    intro: "Ausgeschriebene Schneeschuhtouren der SAC-Sektion Uto.",
  },
  {
    slug: "ski-tours",
    germanSlug: "skitouren",
    types: ["Sk"],
    name: "Skitouren",
    intro: "Ausgeschriebene Skitouren der SAC-Sektion Uto, vom Tagesausflug bis zur mehrtägigen Hochtour auf Ski.",
  },
  {
    slug: "snowboard-tours",
    germanSlug: "snowboardtouren",
    types: ["Sb"],
    name: "Snowboardtouren",
    intro: "Ausgeschriebene Snowboardtouren der SAC-Sektion Uto.",
  },
  {
    slug: "trail-runs",
    germanSlug: "trailrun",
    types: ["Tr"],
    name: "Trailruns",
    intro: "Ausgeschriebene Trailruns der SAC-Sektion Uto.",
  },
  {
    slug: "hikes",
    germanSlug: "wandern",
    types: ["Wa"],
    name: "Wanderungen",
    intro: "Ausgeschriebene Wanderungen der SAC-Sektion Uto auf Bergwegen der Schwierigkeit T1 bis T3.",
  },
];

/** The page a URL slug names in the given language ("skitouren" in German, "ski-tours" in English). */
export function findTourTypePage(locale: Locale, urlSlug: string): TourTypePage | undefined {
  return TOUR_TYPE_PAGES.find((page) => urlSlugOf(locale, page) === urlSlug);
}

/** The slug in a page's URL, in the given language. */
export function urlSlugOf(locale: Locale, page: TourTypePage): string {
  return locale === "de" ? page.germanSlug : page.slug;
}

/** The page's path in the given language: "/touren/skitouren" or "/en/tours/ski-tours". */
export function tourTypePath(locale: Locale, page: TourTypePage): string {
  return locale === "de" ? `/touren/${page.germanSlug}` : `/en/tours/${page.slug}`;
}
