import { localePath, type Locale } from "@/lib/i18n/locale";

/**
 * Landing pages per tour type, so searches like "SAC Uto Skitouren" find a page about
 * exactly that. Each page lists the upcoming tours of its types. Slugs are public URLs
 * (see tourTypePath): changing one breaks links and search results.
 */
export interface TourTypePage {
  /** The page's key in code and in its path, in both languages: /tours/<slug>, /en/tours/<slug>. */
  slug: string;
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
    types: ["Aw"],
    name: "Alpinwanderungen",
    intro: "Ausgeschriebene Alpinwanderungen der SAC-Sektion Uto im anspruchsvollen Gelände (T4 bis T6).",
  },
  {
    slug: "ice-climbing-tours",
    types: ["Ek"],
    name: "Eisklettertouren",
    intro: "Ausgeschriebene Eisklettertouren der SAC-Sektion Uto.",
  },
  {
    slug: "high-alpine-tours",
    types: ["Ht"],
    name: "Hochtouren",
    intro: "Ausgeschriebene Hochtouren der SAC-Sektion Uto auf Gletscher, Firn und Fels.",
  },
  {
    slug: "youth-tours",
    types: ["JS", "JH", "JK", "JB", "JE", "JX"],
    name: "Jugendtouren",
    intro:
      "Ausgeschriebene Touren und Anlässe der Jugend der SAC-Sektion Uto: Skitouren, Hochtouren, Klettern, Bouldern und mehr.",
  },
  {
    slug: "via-ferrata-tours",
    types: ["Ks"],
    name: "Klettersteigtouren",
    intro: "Ausgeschriebene Klettersteigtouren der SAC-Sektion Uto.",
  },
  {
    slug: "climbing-tours",
    types: ["Sp", "Ak"],
    name: "Klettertouren",
    intro: "Ausgeschriebene Kletteranlässe der SAC-Sektion Uto: Sport- und Plaisirklettern sowie Alpinklettern.",
  },
  {
    slug: "mountain-bike-tours",
    types: ["Mb"],
    name: "Mountainbiketouren",
    intro: "Ausgeschriebene Mountainbiketouren der SAC-Sektion Uto.",
  },
  {
    slug: "snowshoe-tours",
    types: ["Ss"],
    name: "Schneeschuhtouren",
    intro: "Ausgeschriebene Schneeschuhtouren der SAC-Sektion Uto.",
  },
  {
    slug: "ski-tours",
    types: ["Sk"],
    name: "Skitouren",
    intro: "Ausgeschriebene Skitouren der SAC-Sektion Uto, vom Tagesausflug bis zur mehrtägigen Hochtour auf Ski.",
  },
  {
    slug: "snowboard-tours",
    types: ["Sb"],
    name: "Snowboardtouren",
    intro: "Ausgeschriebene Snowboardtouren der SAC-Sektion Uto.",
  },
  {
    slug: "trail-runs",
    types: ["Tr"],
    name: "Trailruns",
    intro: "Ausgeschriebene Trailruns der SAC-Sektion Uto.",
  },
  {
    slug: "hikes",
    types: ["Wa"],
    name: "Wanderungen",
    intro: "Ausgeschriebene Wanderungen der SAC-Sektion Uto auf Bergwegen der Schwierigkeit T1 bis T3.",
  },
];

export function findTourTypePage(slug: string): TourTypePage | undefined {
  return TOUR_TYPE_PAGES.find((page) => page.slug === slug);
}

/** The page's path in the given language: "/tours/ski-tours" or "/en/tours/ski-tours". */
export function tourTypePath(locale: Locale, page: TourTypePage): string {
  return localePath(locale, `/tours/${page.slug}`);
}
