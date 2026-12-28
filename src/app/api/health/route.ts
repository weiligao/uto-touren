import { checkCacheHealth } from "@/server/cache-health";
import { NextResponse } from "next/server";

/** Healthy answers are cached briefly on the CDN, so polling costs at most two Redis reads per 5 minutes. */
const HEALTHY_CACHE_CONTROL = "public, s-maxage=300";
const NO_STORE = { "Cache-Control": "no-store" };

/**
 * GET /api/health
 *
 * Whether the cached tours of the current and next year were refreshed recently.
 * Polled daily by .github/workflows/health.yml, which fails (and so notifies the
 * maintainer) on anything but 200. Reveals only cache ages, no tour or visitor data.
 *
 * @success 200 - { ok: true, maxAgeHours, years: [{ year, ageHours, ok }] }
 * @error 503 - a year is missing (except the next year in the first maxAgeHours of January) or
 * older than maxAgeHours, or the cache can't be read
 */
export async function GET() {
  let health;
  try {
    health = await checkCacheHealth();
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("Health check failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ ok: false, error: "Cache unavailable" }, { status: 503, headers: NO_STORE });
  }
  if (!health) {
    return NextResponse.json({ ok: false, error: "No cache configured" }, { status: 503, headers: NO_STORE });
  }
  return NextResponse.json(health, {
    status: health.ok ? 200 : 503,
    headers: health.ok ? { "Cache-Control": HEALTHY_CACHE_CONTROL } : NO_STORE,
  });
}
