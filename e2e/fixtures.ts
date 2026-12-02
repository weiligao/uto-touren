import { test as base, expect, type Page } from "@playwright/test";
import type { Tour, TourDetail } from "../src/lib/types";

/** A title with a comma, as many real SAC titles have (see the shared-link test). */
export const COMMA_TITLE = "Aiguille du Chardonnet 3824 m, Arête Forbes";

const TOUR_TYPES = ["Ht", "Sk", "Wa", "Ks"] as const;

function isoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Today's date in Zurich (YYYY-MM-DD), matching how the app decides what is past. */
function todayInZurich(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(new Date());
}

/**
 * Generated tours for one year: one per month, on the 15th. `isPast` is computed
 * against today, like the real scraper does, so the default (upcoming) view always
 * has some tours. The next year also contains a title with a comma.
 */
function toursForYear(year: number): Tour[] {
  const today = todayInZurich();
  const nextYear = new Date().getFullYear() + 1;
  return Array.from({ length: 12 }, (_, i) => {
    const start = isoDate(year, i + 1, 15);
    const title = year === nextYear && i === 0 ? COMMA_TITLE : `Testtour ${year}-${String(i + 1).padStart(2, "0")}`;
    return {
      date: "",
      start_date: start,
      duration_days: 1 + (i % 3),
      tour_type: TOUR_TYPES[i % TOUR_TYPES.length] ?? "Ht",
      difficulty: "WS",
      group: ["Alle"],
      title,
      leader: "Muster Max",
      status: "open",
      detail_url: `https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail&selected_jahr=${year}&touren_nummer=${year}${i}`,
      isPast: start <= today,
    } satisfies Tour;
  });
}

const DETAIL: TourDetail = {
  route_details: "Aufstieg über den Normalweg.",
  additional_info: null,
  equipment: "Pickel, Steigeisen",
  travel_route: "ÖV",
  accommodation: "Hütte",
  costs: "CHF 120.-",
  registration_start: null,
};

export interface TourApi {
  /** Years requested from /api/scrape, in request order. */
  requestedYears: string[];
  /** Make requests for these years fail with the given status until cleared. */
  failYears: (years: number[], status?: number) => void;
}

/**
 * Answer the browser's tour-data requests with fixtures, so tests never depend on
 * the app server's cache (which is empty in tests) or on sac-uto.ch.
 */
async function mockTourApi(page: Page): Promise<TourApi> {
  const requestedYears: string[] = [];
  let failing = new Map<string, number>();

  await page.route("**/api/scrape?year=*", async (route) => {
    const year = new URL(route.request().url()).searchParams.get("year") ?? "";
    requestedYears.push(year);
    const status = failing.get(year);
    if (status) {
      await route.fulfill({ status, json: { error: "Service unavailable" } });
      return;
    }
    await route.fulfill({ json: { year, tours: toursForYear(Number(year)) } });
  });
  await page.route("**/api/tour-detail?*", (route) => route.fulfill({ json: DETAIL }));

  return {
    requestedYears,
    failYears: (years, status = 503) => {
      failing = new Map(years.map((y) => [String(y), status]));
    },
  };
}

export const test = base.extend<{ tourApi: TourApi }>({
  // Playwright calls this parameter `use`; it's renamed so the React hooks lint rule
  // doesn't mistake it for React's use() hook.
  tourApi: async ({ page }, provide) => {
    await provide(await mockTourApi(page));
  },
});

export { expect };

/** WCAG 2.2 A and AA rules for axe scans, the project's accessibility target. */
export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/**
 * The result counter in the filter header. Phones show a short form ("12 / 24 Touren"),
 * so match on its title, which always holds the full "12 von 24 Touren angezeigt".
 */
export function resultCount(page: Page) {
  return page.getByTitle(/\d+ von \d+ Touren angezeigt/);
}
