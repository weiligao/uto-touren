/**
 * Freshness of the cached tour data, for monitoring (see /api/health).
 *
 * The current and next year are always written to Redis with a TTL of
 * CACHE_REVALIDATE_SECONDS (nightly by the cron job, or by an on-demand scrape), so
 * their age is that TTL minus what remains. No extra bookkeeping key is needed.
 */

import "server-only";
import { getRegularUpdateScrapeTasks } from "@/lib/constants";
import { redis } from "@/server/redis";
import { CACHE_REVALIDATE_SECONDS } from "@/server/sac-fetch";

/** The nightly refresh may fail once (e.g. SAC briefly down) before this counts as stale. */
const MAX_CACHE_AGE_HOURS = 48;

interface YearFreshness {
  year: string;
  /** Hours since the year was last written, or null if unknown. */
  ageHours: number | null;
  ok: boolean;
  problem?: string;
}

export interface CacheHealth {
  ok: boolean;
  maxAgeHours: number;
  years: YearFreshness[];
}

function freshness(year: string, ttlSeconds: number): YearFreshness {
  if (ttlSeconds === -2) {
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
 * Age of the cached current and next year. Returns null without Redis (nothing to
 * check); throws if Redis can't be read.
 */
export async function checkCacheHealth(): Promise<CacheHealth | null> {
  if (!redis) {
    return null;
  }
  const client = redis;
  const years = getRegularUpdateScrapeTasks().map((task) => task.year);
  const ttls = await Promise.all(years.map((year) => client.ttl(year)));
  const results = years.map((year, i) => freshness(year, ttls[i] ?? -2));
  return { ok: results.every((r) => r.ok), maxAgeHours: MAX_CACHE_AGE_HOURS, years: results };
}
