import "server-only";

import { withCurrentIsPast } from "@/lib/tour-query";
import { yearsToLoad } from "@/lib/tour-years";
import type { Tour } from "@/lib/types";
import { getCachedToursOnly } from "@/server/tours";
import { unstable_rethrow } from "next/navigation";

/**
 * Cached tours of one year, or [] if the year isn't cached or can't be read. Never
 * scrapes: a cache miss would otherwise hold the HTML for a whole scrape (up to a
 * minute). The home page's client loads missing years from /api/scrape after mount.
 */
async function cachedToursOrEmpty(year: string): Promise<Tour[]> {
  try {
    return (await getCachedToursOnly(year)) ?? [];
  } catch (err) {
    // Let Next handle its own control-flow errors (e.g. dynamic rendering bailouts).
    unstable_rethrow(err);
    return [];
  }
}

/**
 * Upcoming tours from the cache, for pages that render tours on the server. Upcoming
 * tours are all in the current or next year, so only those years are read.
 */
export async function getUpcomingCachedTours(): Promise<Tour[]> {
  const years = yearsToLoad({ showPastTours: false, selectedYears: new Set() });
  const perYear = await Promise.all(years.map(cachedToursOrEmpty));
  return withCurrentIsPast(perYear.flat()).filter((tour) => !tour.isPast);
}
