import "server-only";
import type { Redis } from "@upstash/redis";
import { YEARS } from "@/lib/constants";
import {
  FULL_SCRAPE_COMPLETE_KEY,
  FULL_SCRAPE_COMPLETE_TIMESTAMP_KEY,
  KEY_PREFIX,
  scrapedYearKey,
  TOUR_COUNTS_KEY,
  toursKey,
} from "./keys";

/**
 * Until January 2027 the keys had no prefix. The nightly job moves the tour cache; until its first run, and under the
 * read-only token, the cache is also read under the old names. Accounts: auth/old-keys.ts.
 */

export const oldName = (key: string) => key.slice(KEY_PREFIX.length);

/** Move keys in one transaction. Skips those that are gone or already moved; renaming keeps their expiry. */
export async function moveKeys(redis: Redis, keys: Iterable<string>): Promise<void> {
  const transaction = redis.multi();
  for (const key of keys) {
    transaction.renamenx(oldName(key), key);
  }
  const results = await transaction.exec({ keepErrors: true });
  const failed = results.find(({ error }) => error && !error.includes("no such key"));
  if (failed) {
    throw new Error(`Moving Redis keys failed: ${failed.error}`);
  }
}

/** Move the tour cache, once: past years are stored only there, and without them the nightly job would scrape them all. */
export async function moveTourCache(redis: Redis): Promise<void> {
  if ((await redis.exists(oldName(FULL_SCRAPE_COMPLETE_KEY))) === 0) {
    return;
  }
  await moveKeys(redis, [
    ...YEARS.flatMap((year) => [toursKey(year), scrapedYearKey(year)]),
    TOUR_COUNTS_KEY,
    FULL_SCRAPE_COMPLETE_KEY,
    FULL_SCRAPE_COMPLETE_TIMESTAMP_KEY,
  ]);
}
