import { resolveTours } from "@/server/tours";
import { YEARS } from "@/lib/constants";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { UpstreamError } from "@/server/scrape/scraper";

export const maxDuration = 60;

const VALID_YEARS = new Set<string>(YEARS);

/**
 * Cache headers for a year's tours. `s-maxage` lets Vercel's CDN answer repeat
 * requests without invoking this function (a busy year is several hundred KB);
 * `max-age` alone only caches in the visitor's browser.
 * - Current and next year: 1 hour, like the server's memory cache for these years,
 *   so the nightly refresh shows up within about an hour.
 * - Past years: 7 days. Their data no longer changes.
 */
const LIVE_YEAR_CACHE_CONTROL = "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400";
const PAST_YEAR_CACHE_CONTROL = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800";
const NO_STORE = { "Cache-Control": "no-store" };

/** Same notion of "current year" as the Redis TTLs in src/server/tours.ts (server clock). */
function cacheControlForYear(year: string): string {
  return Number(year) >= new Date().getFullYear() ? LIVE_YEAR_CACHE_CONTROL : PAST_YEAR_CACHE_CONTROL;
}

/**
 * GET /api/scrape?year=YYYY
 *
 * Returns tours for a given year from cache or SAC.
 *
 * @query year - Year as string (required, must be in VALID_YEARS range)
 *
 * @success 200 - { year, tours: Tour[] }
 * @error 400 - Invalid year parameter
 * @error 429 - SAC rate-limited us
 * @error 503 - Year not cached and an on-demand scrape ran recently (Retry-After set)
 * @error 502 - Failed to fetch from SAC (any other upstream error)
 * @error 500 - Internal error
 */
export async function GET(request: NextRequest) {
  const year = request.nextUrl.searchParams.get("year") ?? "";

  if (!VALID_YEARS.has(year)) {
    return NextResponse.json({ error: "Invalid year" }, { status: 400, headers: NO_STORE });
  }

  try {
    const tours = await resolveTours(year);
    return NextResponse.json({ year, tours }, { headers: { "Cache-Control": cacheControlForYear(year) } });
  } catch (err) {
    if (err instanceof UpstreamError) {
      // Sanitize error message to prevent information disclosure
      // (SAC URLs, internal error details, etc.).
      // Map all non-429 upstream errors to 502 Bad Gateway so clients can
      // distinguish "upstream down" from "our server failed" (500).
      if (err.httpStatus === 503) {
        // Another request scraped this year moments ago (on-demand scrape lock);
        // its result will be in the cache shortly.
        return NextResponse.json(
          { error: "Tour data is being refreshed, please try again shortly" },
          { status: 503, headers: { ...NO_STORE, "Retry-After": "60" } },
        );
      }
      if (err.httpStatus === 429) {
        return NextResponse.json(
          { error: "Service temporarily unavailable, please try again later" },
          { status: 429, headers: NO_STORE },
        );
      }
      return NextResponse.json({ error: "Failed to fetch tour data" }, { status: 502, headers: NO_STORE });
    }
    // eslint-disable-next-line no-console
    console.error("Scrape failed:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500, headers: NO_STORE });
  }
}

