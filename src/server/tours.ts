/**
 * Shared tour resolution logic used by both the API route and the page server component.
 * Module-level caches (inFlight, scrapeResultCache) are singletons per server instance,
 * so deduplication and memory caching work across both callers.
 */

import "server-only";
import { CACHE_REVALIDATE_SECONDS } from "@/server/sac-fetch";
import { UpstreamError, scrapeTours } from "@/server/scrape/scraper";
import { redis, redisReadOnly } from "@/server/redis";
import { YEARS } from "@/lib/constants";
import { isTourStatus, type Tour } from "@/lib/types";
import { unstable_rethrow } from "next/navigation";

/** Cache TTL in milliseconds. Derived from CACHE_REVALIDATE_SECONDS to avoid repeating the unit conversion at call sites. */
const CACHE_REVALIDATE_MS = CACHE_REVALIDATE_SECONDS * 1000;

/**
 * Determine the Redis cache TTL (in seconds) for a given year.
 *
 * - Current and next year: finite TTL (CACHE_REVALIDATE_SECONDS). These years
 *   change frequently and are refreshed daily by the cron job; the TTL provides
 *   a fallback window if a scrape fails.
 * - Historical years: no TTL (returns undefined → never expires). Past tour data
 *   is immutable, so it is cached permanently.
 *
 * An unparseable year falls back to the finite TTL so a malformed entry cannot
 * live in the cache forever.
 *
 * @param year - The year as a string (e.g. "2026").
 * @param currentYear - The current calendar year, passed in to avoid repeated
 *   Date construction when called in a loop.
 * @returns TTL in seconds, or undefined for no expiration.
 */
function getCacheTTLForYear(year: string, currentYear: number): number | undefined {
  const yearNum = Number.parseInt(year, 10);
  if (!Number.isInteger(yearNum)) {
    return CACHE_REVALIDATE_SECONDS;
  }
  const isCurrentOrNext = yearNum === currentYear || yearNum === currentYear + 1;
  return isCurrentOrNext ? CACHE_REVALIDATE_SECONDS : undefined;
}

// In-flight deduplication: if a scrape for the same year is already running,
// return the same promise instead of issuing duplicate upstream requests.
// Memory is bounded to the number of valid years (~15 years), so no cleanup needed.
const inFlight = new Map<string, Promise<Tour[]>>();

// Module-level short-circuit cache: avoids Redis round-trips within a single instance lifetime.
// On serverless (Vercel), instances are recycled after inactivity, so entries rarely survive long.
// Bounded to valid years only, so memory usage is negligible (~15 entries max).
// Expired entries are kept (not deleted) so they can serve as a stale fallback; see getStaleTours.
const scrapeResultCache = new Map<string, { tours: Tour[]; ts: number }>();

/**
 * Memory TTL for years the cron refreshes daily (current and next year). Short enough
 * that a warm instance picks up the nightly Redis refresh within an hour, so statuses
 * (open / full) are at most about a day old. An expiry costs one Redis read, not a scrape.
 */
export const LIVE_YEAR_MEMORY_TTL_MS = 60 * 60 * 1000;

/**
 * Memory TTL for a year: LIVE_YEAR_MEMORY_TTL_MS for current/next year (and unparseable
 * years), CACHE_REVALIDATE_MS for historical years, whose data never changes.
 */
function getMemoryTTLForYear(year: string): number {
  return getCacheTTLForYear(year, new Date().getFullYear()) === undefined
    ? CACHE_REVALIDATE_MS
    : LIVE_YEAR_MEMORY_TTL_MS;
}

/** Check if tours are cached in memory and have not exceeded the year's memory TTL. */
function getCachedTours(year: string): Tour[] | null {
  const entry = scrapeResultCache.get(year);
  if (!entry) {
    return null;
  }
  if (Date.now() - entry.ts > getMemoryTTLForYear(year)) {
    return null;
  }
  return entry.tours;
}

/**
 * Tours held in memory for a year that are past their memory TTL but younger than
 * CACHE_REVALIDATE_MS. Used only when Redis has no entry (e.g. a Redis outage), so the
 * short live-year TTL never causes more SAC scrapes than the previous 7-day memory TTL did.
 */
function getStaleTours(year: string): Tour[] | null {
  const entry = scrapeResultCache.get(year);
  if (!entry || Date.now() - entry.ts > CACHE_REVALIDATE_MS) {
    return null;
  }
  return entry.tours;
}

/** Validate that a string is non-empty. */
function isNonEmptyString(val: unknown): val is string {
  return typeof val === "string" && val.length > 0;
}

/** Type guard to validate Tour shape and ensure data consistency. */
function isTour(obj: unknown): obj is Tour {
  if (!obj || typeof obj !== "object") {
    return false;
  }
  const tour = obj as Record<string, unknown>;
  return (
    isNonEmptyString(tour.date) &&
    isNonEmptyString(tour.start_date) &&
    typeof tour.duration_days === "number" &&
    Number.isFinite(tour.duration_days) &&
    tour.duration_days > 0 &&
    typeof tour.tour_type === "string" &&
    typeof tour.difficulty === "string" &&
    Array.isArray(tour.group) &&
    tour.group.every((g) => isNonEmptyString(g)) &&
    isNonEmptyString(tour.title) &&
    typeof tour.leader === "string" &&
    isTourStatus(tour.status) &&
    (tour.detail_url === null || isNonEmptyString(tour.detail_url)) &&
    typeof tour.isPast === "boolean"
  );
}

/** Retrieve and validate tour cache from Redis. Returns null if miss, corrupted, or unavailable. */
async function getRedisCache(year: string): Promise<Tour[] | null> {
  if (!redis) {
    return null;
  }
  try {
    const data = await redis.get<Tour[]>(year);
    if (!data) {
      return null;
    }
    if (!Array.isArray(data)) {
      // eslint-disable-next-line no-console
      console.warn("Redis data is not a valid array for year:", year);
      return null;
    }
    if (data.length === 0) {
      return data;
    }
    // Sample validation: check first, last, and one random middle tour to detect corruption.
    const indicesToCheck: number[] = [0];
    if (data.length > 1) {
      indicesToCheck.push(data.length - 1);
    }
    if (data.length > 2) {
      indicesToCheck.push(1 + Math.floor(Math.random() * (data.length - 2)));
    }
    if (!indicesToCheck.map((i) => data[i]).every((tour) => isTour(tour))) {
      // eslint-disable-next-line no-console
      console.warn("Redis data validation failed for year:", year);
      return null;
    }
    return data;
  } catch (err) {
    // Next signals dynamic rendering by throwing from fetch (Upstash uses no-store).
    // Swallowing it here would make a build-time render look like a cache miss and
    // trigger a full SAC scrape, so let Next's internal errors through.
    unstable_rethrow(err);
    // eslint-disable-next-line no-console
    console.warn("Redis get failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

/**
 * Write tours to Redis with a year-appropriate TTL (see getCacheTTLForYear):
 * current/next year expire after CACHE_REVALIDATE_SECONDS, historical years
 * are stored without expiration. No-op when Redis is not configured.
 * Errors are swallowed (logged) since a failed cache write is not fatal.
 */
async function writeToursToRedis(year: string, tours: Tour[]): Promise<void> {
  if (!redis) {
    return;
  }
  try {
    const ttl = getCacheTTLForYear(year, new Date().getFullYear());
    const options = ttl ? { ex: ttl } : {};
    await redis.set(year, tours, options);
    await redis.hset(TOUR_COUNTS_KEY, { [year]: tours.length });
  } catch (err) {
    unstable_rethrow(err);
    // eslint-disable-next-line no-console
    console.warn("Redis set failed:", err instanceof Error ? err.message : err);
  }
}

/**
 * Redis hash of year → number of cached tours, kept beside the tours themselves so the
 * home page can show the total of every year without loading all of them (about 15 MB).
 * Written with every year's tours; counts for years cached before this hash existed are
 * filled in by backfillTourCounts. Never expires: a past year's count never changes.
 */
const TOUR_COUNTS_KEY = "tour_counts";

/** Per-year tour counts from Redis, or null if Redis is missing or fails. */
async function readTourCounts(): Promise<Record<string, unknown> | null> {
  if (!redis) {
    return null;
  }
  try {
    return (await redis.hgetall<Record<string, unknown>>(TOUR_COUNTS_KEY)) ?? {};
  } catch (err) {
    unstable_rethrow(err);
    // eslint-disable-next-line no-console
    console.warn("Redis hgetall failed:", err instanceof Error ? err.message : err);
    return null;
  }
}

function countOf(counts: Record<string, unknown>, year: string): number | null {
  const count = Number(counts[year]);
  return counts[year] !== undefined && counts[year] !== null && Number.isInteger(count) && count >= 0 ? count : null;
}

/**
 * Number of tours in every year (2013 to next year), from the counts in Redis. One small
 * Redis read; never loads tours and never scrapes. Null while any year has no count, so
 * callers can fall back instead of showing a total that is too small.
 */
export async function getTotalTourCount(): Promise<number | null> {
  const counts = await readTourCounts();
  if (!counts) {
    return null;
  }
  let total = 0;
  for (const year of YEARS) {
    const count = countOf(counts, year);
    if (count === null) {
      return null;
    }
    total += count;
  }
  return total;
}

/**
 * Store the tour count of every cached year that has none yet, reading the year from
 * the cache only (never scrapes). Needed once for years cached before counts were kept;
 * afterwards every write records its count. Returns the years filled in.
 */
export async function backfillTourCounts(): Promise<string[]> {
  const counts = await readTourCounts();
  if (!redis || !counts) {
    return [];
  }
  const filled: string[] = [];
  for (const year of YEARS) {
    if (countOf(counts, year) !== null) {
      continue;
    }
    const tours = await getCachedToursOnly(year);
    if (tours === null) {
      continue;
    }
    try {
      await redis.hset(TOUR_COUNTS_KEY, { [year]: tours.length });
      filled.push(year);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn("Failed to store tour count", { year, error: err instanceof Error ? err.message : err });
    }
  }
  return filled;
}

/** Below this many cached tours, a year is too small for the shrink check to be meaningful. */
const MIN_TOURS_FOR_SHRINK_CHECK = 20;

/**
 * True if replacing `previousCount` cached tours with `nextCount` looks like a broken
 * scrape rather than real data: more than half the tours disappearing at once. Tours
 * are rarely removed from SAC's listing (cancelled ones stay with a status), so this
 * catches truncated scrapes and markup changes that make the parser find nothing.
 */
export function isImplausibleShrink(previousCount: number, nextCount: number): boolean {
  return previousCount >= MIN_TOURS_FOR_SHRINK_CHECK && nextCount < previousCount * 0.5;
}

export type ReplaceResult = { written: true } | { written: false; reason: string };

/**
 * Write freshly scraped tours over the cached year, unless the result is implausibly
 * smaller than what is cached (see isImplausibleShrink). Used by the cron job, which
 * replaces existing data; keeping the old data is safer than publishing a broken year.
 */
export async function replaceCachedTours(year: string, tours: Tour[]): Promise<ReplaceResult> {
  if (redis) {
    let previousCount = 0;
    try {
      const previous = await redis.get<unknown>(year);
      previousCount = Array.isArray(previous) ? previous.length : 0;
    } catch (err) {
      // Can't compare: refuse rather than risk overwriting good data blindly.
      return {
        written: false,
        reason: `could not read cached year: ${err instanceof Error ? err.message : String(err)}`,
      };
    }
    if (isImplausibleShrink(previousCount, tours.length)) {
      return { written: false, reason: `scraped ${tours.length} tours, cached ${previousCount}` };
    }
  }
  await writeToursToRedis(year, tours);
  scrapeResultCache.set(year, { tours, ts: Date.now() });
  return { written: true };
}

/**
 * Store freshly scraped tours in memory and Redis. The Redis write is awaited: on
 * serverless hosts work left running after the response may be frozen and lost, and
 * then other instances would find no cache and be blocked by the scrape lock.
 * Write errors are logged, not thrown (see writeToursToRedis).
 */
async function persistToCache(year: string, tours: Tour[]): Promise<void> {
  scrapeResultCache.set(year, { tours, ts: Date.now() });
  await writeToursToRedis(year, tours);
}

/**
 * Read tours for a year from the memory or Redis cache only. Never scrapes SAC,
 * so callers (e.g. the public MCP endpoint) cannot cause upstream load.
 * Returns null when the year is not cached.
 */
export async function getCachedToursOnly(year: string): Promise<Tour[] | null> {
  const cached = getCachedTours(year);
  if (cached !== null) {
    return cached;
  }
  const redisTours = await getRedisCache(year);
  if (redisTours === null) {
    return getStaleTours(year);
  }
  scrapeResultCache.set(year, { tours: redisTours, ts: Date.now() });
  return redisTours;
}

/**
 * How long an on-demand scrape of a year blocks further on-demand scrapes of that year,
 * across all server instances. Visitors can trigger these scrapes (a cache miss on the
 * page or /api/scrape), so this caps SAC load at one scrape per year per window, even
 * if the scrape fails. The nightly cron job does not take this lock.
 */
export const ON_DEMAND_SCRAPE_LOCK_SECONDS = 600;
const SCRAPE_LOCK_PREFIX = "scrape-lock:";

/**
 * Try to take the on-demand scrape lock for a year. Returns true without Redis (no
 * shared state to coordinate through) or if Redis fails, which keeps the previous
 * behaviour rather than making cached-data outages worse.
 */
async function acquireScrapeLock(year: string): Promise<boolean> {
  if (!redis) {
    return true;
  }
  try {
    const result = await redis.set(`${SCRAPE_LOCK_PREFIX}${year}`, new Date().toISOString(), {
      nx: true,
      ex: ON_DEMAND_SCRAPE_LOCK_SECONDS,
    });
    return result === "OK";
  } catch (err) {
    unstable_rethrow(err);
    // eslint-disable-next-line no-console
    console.warn("Scrape lock unavailable:", err instanceof Error ? err.message : err);
    return true;
  }
}

/**
 * Resolve tours for a given year, with three-tier caching and in-flight deduplication.
 * Prevents duplicate concurrent scrapes by tracking promises in-flight.
 *
 * Cache strategy:
 * 1. Memory cache (current/next year: 1 hour, so the nightly refresh is picked up;
 *    historical years: 7 days)
 * 2. Redis cache (current/next year: 7-day TTL for fallback if a scrape fails;
 *    historical years: no TTL since past tour data is immutable)
 * 3. Expired memory entry younger than 7 days, if Redis has nothing (e.g. outage)
 * 4. Fresh scrape from SAC, unless Redis is read-only (dev server, previews)
 */
export async function resolveTours(year: string): Promise<Tour[]> {
  const existingFlight = inFlight.get(year);
  if (existingFlight) {
    return existingFlight;
  }

  const cached = getCachedTours(year);
  if (cached !== null) {
    return cached;
  }

  let resolveFlight!: (tours: Tour[]) => void;
  let rejectFlight!: (err: unknown) => void;
  const flightPromise = new Promise<Tour[]>((res, rej) => {
    resolveFlight = res;
    rejectFlight = rej;
  });
  // Suppress unhandled rejection when no concurrent waiters are attached to flightPromise.
  flightPromise.catch(() => {});
  inFlight.set(year, flightPromise);

  try {
    const redisTours = await getRedisCache(year);
    if (redisTours !== null) {
      // Populate memory cache so subsequent requests on this instance skip Redis.
      scrapeResultCache.set(year, { tours: redisTours, ts: Date.now() });
      resolveFlight(redisTours);
      return redisTours;
    }

    const stale = getStaleTours(year);
    if (stale !== null) {
      resolveFlight(stale);
      return stale;
    }

    // With the read-only token, neither the scrape lock nor the result can be stored, so
    // every request for this year would scrape SAC again. Serve only what is cached.
    if (redisReadOnly) {
      throw new UpstreamError(`Tours for ${year} are not cached, and this deployment cannot cache a scrape`, 503);
    }
    if (!(await acquireScrapeLock(year))) {
      throw new UpstreamError(`Tours for ${year} were scraped recently; try again later`, 503);
    }

    const tours = await scrapeTours({ year });
    await persistToCache(year, tours);
    resolveFlight(tours);
    return tours;
  } catch (err) {
    rejectFlight(err);
    throw err;
  } finally {
    inFlight.delete(year);
  }
}
