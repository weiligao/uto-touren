import { checkRateLimit } from "@/server/rate-limit";
import { EMPTY_DETAIL, cachedFetchDetail, checkDetailUrl, validateDetailUrl } from "@/server/tour-detail";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * Successful responses are cached on Vercel's CDN, so repeat requests for the same
 * tour skip this function, Redis and SAC entirely. Errors are never cached. Kept short
 * (1 hour, then one stale answer within a day) because the server already caches the
 * detail page for a day (TOUR_DETAIL_CACHE_SECONDS); longer CDN times would add up.
 */
const CDN_CACHE_CONTROL = "public, s-maxage=3600, stale-while-revalidate=86400";
const NO_STORE = { "Cache-Control": "no-store" };

/**
 * GET /api/tour-detail?url=<detail_url>
 *
 * Returns parsed details for one tour. Requests are rate limited per client, and URLs
 * that the cached tour data shows are not real tours are rejected. When the data for
 * the URL's year is not cached, the request is allowed so the website's calendar export
 * keeps working, as long as the rate limit counted it. In a Redis outage (or once the
 * Upstash command quota is used up) neither check works, and the request is refused
 * rather than fetched unthrottled; the export then goes ahead without the details.
 *
 * @success 200 - TourDetail (all fields null if SAC could not be reached)
 * @error 400 - Not an https URL on sac-uto.ch
 * @error 404 - Not the detail URL of a cached tour
 * @error 429 - Rate limit exceeded (Retry-After header set)
 * @error 503 - Neither the tour nor the rate limit could be checked (Redis unavailable)
 */
export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url") ?? "";
  const url = validateDetailUrl(rawUrl);
  if (!url) {
    return NextResponse.json({ error: "Invalid URL" }, { status: 400, headers: NO_STORE });
  }

  const limit = await checkRateLimit(request, ["tourDetailApi"]);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const status = await checkDetailUrl(url);
  if (status === "unknown") {
    return NextResponse.json({ error: "Unknown tour" }, { status: 404, headers: NO_STORE });
  }
  if (status === "unverifiable" && limit.failedOpen) {
    return NextResponse.json({ error: "Tour data unavailable" }, { status: 503, headers: NO_STORE });
  }

  const result = await cachedFetchDetail(url.href).catch(() => EMPTY_DETAIL);
  // All-null means SAC was unreachable (or the page is empty): don't let the CDN keep it.
  const isEmpty = Object.values(result).every((v) => v === null);
  return NextResponse.json(result, { headers: isEmpty ? NO_STORE : { "Cache-Control": CDN_CACHE_CONTROL } });
}
