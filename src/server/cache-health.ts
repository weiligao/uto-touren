/**
 * Freshness of the cached tour data, for monitoring (see /api/health).
 *
 * The current and next year are always written to Redis with a TTL of
 * CACHE_REVALIDATE_SECONDS (nightly by the cron job, or by an on-demand scrape), so
 * their age is that TTL minus what remains. No extra bookkeeping key is needed.
 */

import "server-only";
import { getRegularUpdateScrapeTasks } from "@/lib/constants";
import { toursKey } from "@/server/keys";
import { oldName } from "@/server/old-keys";
import { redis } from "@/server/redis";
import { CACHE_REVALIDATE_SECONDS } from "@/server/sac-fetch";

/** The nightly refresh may fail once (e.g. SAC briefly down) before this counts as stale. */
const MAX_CACHE_AGE_HOURS = 48;

/**
 * True in the first MAX_CACHE_AGE_HOURS of a calendar year. The last nightly refresh of
 * the old year didn't cover the new "next year" yet, so that year may still be missing
 * until a refresh in the new year has stored it (or failed once, as allowed above).
 */
function isStartOfYear(now: Date): boolean {
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  return now.getTime() - startOfYear.getTime() < MAX_CACHE_AGE_HOURS * 3_600_000;
}

interface YearFreshness {
  year: string;
  /** Hours since the year was last written, or null if unknown or not cached. */
  ageHours: number | null;
  ok: boolean;
  problem?: string;
}

export interface CacheHealth {
  ok: boolean;
  maxAgeHours: number;
  years: YearFreshness[];
}

function freshness(year: string, ttlSeconds: number, mayBeMissing: boolean): YearFreshness {
  if (ttlSeconds === -2) {
    if (mayBeMissing) {
      return { year, ageHours: null, ok: true };
    }
    return { year, ageHours: null, ok: false, problem: "not cached" };
  }
  if (ttlSeconds === -1 || ttlSeconds > CACHE_REVALIDATE_SECONDS) {
    return { year, ageHours: null, ok: false, problem: "cached without the expected expiry" };
  }
  const ageHours = Math.round(((CACHE_REVALIDATE_SECONDS - ttlSeconds) / 3600) * 10) / 10;
  const ok = ageHours <= MAX_CACHE_AGE_HOURS;
  return ok ? { year, ageHours, ok } : { year, ageHours, ok, problem: `older than ${MAX_CACHE_AGE_HOURS} hours` };
}

/**
 * Age of the cached current and next year. The next year may be missing right after New
 * Year (see isStartOfYear); the current year never may. Returns null without Redis (nothing to
 * check); throws if Redis can't be read.
 */
export async function checkCacheHealth(): Promise<CacheHealth | null> {
  if (!redis) {
    return null;
  }
  const client = redis;
  const now = new Date();
  const nextYear = String(now.getFullYear() + 1);
  const years = getRegularUpdateScrapeTasks().map((task) => task.year);
  const ttls = await Promise.all(
    years.map(async (year) => {
      const ttl = await client.ttl(toursKey(year));
      return ttl === -2 ? client.ttl(oldName(toursKey(year))) : ttl;
    }),
  );
  const results = years.map((year, i) => freshness(year, ttls[i] ?? -2, year === nextYear && isStartOfYear(now)));
  return { ok: results.every((r) => r.ok), maxAgeHours: MAX_CACHE_AGE_HOURS, years: results };
}
