import "server-only";

/** Start of every Redis key: Gipfelfenster keeps its accounts in the same database, under `gipfelfenster:`. */
export const KEY_PREFIX = "uto-touren:";

// The tour cache (tours.ts) and the nightly job's progress. Accounts: auth/keys.ts.
export const toursKey = (year: string) => `${KEY_PREFIX}${year}`;
export const TOUR_COUNTS_KEY = `${KEY_PREFIX}tour_counts`;
export const scrapeLockKey = (year: string) => `${KEY_PREFIX}scrape-lock:${year}`;
export const scrapedYearKey = (year: string) => `${KEY_PREFIX}scraped_year:${year}`;
export const FULL_SCRAPE_COMPLETE_KEY = `${KEY_PREFIX}full_scrape_complete`;
export const FULL_SCRAPE_COMPLETE_TIMESTAMP_KEY = `${KEY_PREFIX}full_scrape_complete_at`;
