/**
 * Landing pages per tour type (/touren/<slug>), so searches like "SAC Uto Skitouren"
 * find a page about exactly that. Each page lists the upcoming tours of its types.
 * Slugs are public URLs: changing one breaks links and search results.
 */
export interface TourTypePage {
  slug: string;
  /** Tour type codes from TOUR_TYPES. */
  types: readonly string[];
  /** Plural name used in the heading, e.g. "Skitouren". */
  name: string;
  /** One sentence shown under the heading and used in the meta description. */
  intro: string;
}

export const TOUR_TYPE_PAGES: readonly TourTypePage[] = [
  {
    slug: "skitouren",
    types: ["Sk"],
    name: "Skitouren",
    intro: "Ausgeschriebene Skitouren der SAC-Sektion Uto, vom Tagesausflug bis zur mehrtägigen Hochtour auf Ski.",
  },
  {
    slug: "hochtouren",
    types: ["Ht"],
    name: "Hochtouren",
    intro: "Ausgeschriebene Hochtouren der SAC-Sektion Uto auf Gletscher, Firn und Fels.",
  },
  {
    slug: "schneeschuhtouren",
    types: ["Ss"],
    name: "Schneeschuhtouren",
    intro: "Ausgeschriebene Schneeschuhtouren der SAC-Sektion Uto.",
  },
  {
    slug: "wandern",
    types: ["Wa"],
    name: "Wanderungen",
    intro: "Ausgeschriebene Wanderungen der SAC-Sektion Uto auf Bergwegen der Schwierigkeit T1 bis T3.",
  },
  {
    slug: "alpinwandern",
    types: ["Aw"],
    name: "Alpinwanderungen",
    intro: "Ausgeschriebene Alpinwanderungen der SAC-Sektion Uto im anspruchsvollen Gelände (T4 bis T6).",
  },
  {
    slug: "klettern",
    types: ["Sp", "Ak"],
    name: "Klettertouren",
    intro: "Ausgeschriebene Kletteranlässe der SAC-Sektion Uto: Sport- und Plaisirklettern sowie Alpinklettern.",
  },
  {
    slug: "klettersteige",
    types: ["Ks"],
    name: "Klettersteigtouren",
    intro: "Ausgeschriebene Klettersteigtouren der SAC-Sektion Uto.",
  },
  {
    slug: "eisklettern",
    types: ["Ek"],
    name: "Eiskletteranlässe",
    intro: "Ausgeschriebene Eiskletteranlässe der SAC-Sektion Uto.",
  },
  {
    slug: "mountainbike",
    types: ["Mb"],
    name: "Mountainbiketouren",
    intro: "Ausgeschriebene Mountainbiketouren der SAC-Sektion Uto.",
  },
  {
    slug: "trailrun",
    types: ["Tr"],
    name: "Trailruns",
    intro: "Ausgeschriebene Trailruns der SAC-Sektion Uto.",
  },
  {
    slug: "snowboardtouren",
    types: ["Sb"],
    name: "Snowboardtouren",
    intro: "Ausgeschriebene Snowboardtouren der SAC-Sektion Uto.",
  },
  {
    slug: "jugend",
    types: ["JS", "JH", "JK", "JB", "JE", "JX"],
    name: "Jugendtouren",
    intro:
      "Ausgeschriebene Touren und Anlässe der Jugend der SAC-Sektion Uto: Skitouren, Hochtouren, Klettern, Bouldern und mehr.",
  },
];

export function findTourTypePage(slug: string): TourTypePage | undefined {
  return TOUR_TYPE_PAGES.find((page) => page.slug === slug);
}
