import HomeClient from "@/app/HomeClient";
import { getCachedToursOnly } from "@/server/tours";
import { withCurrentIsPast } from "@/lib/tour-query";
import { yearsToLoad } from "@/lib/tour-years";
import type { Tour } from "@/lib/types";
import { unstable_rethrow } from "next/navigation";
import { Suspense } from "react";

// Render on every request. Without this, Next prerenders the page at build time and
// the tours in the initial HTML would be frozen until the next deploy.
export const dynamic = "force-dynamic";

/**
 * Cached tours of one year, or [] if the year isn't cached or can't be read. Never
 * scrapes: a cache miss would otherwise hold the HTML for a whole scrape (up to a
 * minute). The client loads missing years from /api/scrape after mount instead.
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

export default async function Home() {
  // The default view shows upcoming tours, which are all in the current or next year.
  // Send only those, so the first render shows the full default view (in December
  // mostly next year's tours) without sending past tours the view hides anyway.
  const years = yearsToLoad({ showPastTours: false, selectedYears: new Set() });
  const perYear = await Promise.all(years.map(cachedToursOrEmpty));
  const initialTours = withCurrentIsPast(perYear.flat()).filter((tour) => !tour.isPast);

  return (
    <div className="bg-gray-50 flex-1">
      {/* Header rendered server-side: h1 and description are in the initial HTML
          for crawlers and LCP without requiring JavaScript. */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2 leading-none">
            <svg
              aria-hidden="true"
              className="h-6 w-6 text-blue-600 shrink-0 self-center"
              fill="none"
              viewBox="0 0 20 14"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M0 13 L7 0 L11 6 L14 2 L20 13 Z" />
            </svg>
            UtoTouren
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Touren von sac-uto.ch suchen, filtern und in Google Kalender oder als .ics exportieren
          </p>
        </div>
      </header>
      {/* Suspense required because HomeClient uses useSearchParams. */}
      <Suspense>
        <HomeClient initialTours={initialTours} />
      </Suspense>
    </div>
  );
}
