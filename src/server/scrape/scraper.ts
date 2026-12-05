import "server-only";
import type { Tour } from "@/lib/types";
import { redisReadOnly } from "@/server/redis";
import { FETCH_TIMEOUT_MS, SAC_FETCH_HEADERS } from "@/server/sac-fetch";
import { getTotalCount, parseTourRows } from "./parser";

const BASE_URL = "https://www.sac-uto.ch/de/aktivitaeten/touren-und-kurse/";
const PAGE_SIZE = 50;
/**
 * Safety cap on pagination (5,000 tours per year). Busy years already exceed 1,400
 * tours, so the previous cap of 2,000 would soon have cut years off silently.
 */
const MAX_OFFSET = 5000;
const DELAY_BETWEEN_PAGES_MS = 1000;
const EMPTY_PAGE_RETRIES = 2;
const RETRY_DELAY_MS = 3000;

export class UpstreamError extends Error {
  constructor(
    message: string,
    public readonly httpStatus: number,
  ) {
    super(message);
  }
}

/**
 * How many tours a scrape may fall short of SAC's reported total and still count as
 * complete. Allows for rows the parser skips (e.g. an unparseable date) without
 * accepting a scrape that stopped early.
 */
export function allowedShortfall(total: number): number {
  return Math.max(3, Math.ceil(total * 0.02));
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Fetch a single SAC page and return its HTML, or null on network/timeout failure. Throws UpstreamError on non-2xx responses. */
async function fetchPage(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: SAC_FETCH_HEADERS,
    }).catch(() => null);
    if (!resp) {
      return null;
    }
    if (!resp.ok) {
      if (resp.status === 429) {
        const retryAfter = resp.headers.get("Retry-After");
        const retryAfterSecs = retryAfter ? parseInt(retryAfter, 10) : null;
        const msg = Number.isFinite(retryAfterSecs)
          ? `SAC server is rate-limiting requests. Retry after ${retryAfterSecs}s.`
          : "SAC server is rate-limiting requests. Please try again later.";
        throw new UpstreamError(msg, 429);
      }
      throw new UpstreamError(`Upstream returned ${resp.status}`, 502);
    }
    return await resp.text();
  } finally {
    clearTimeout(timeoutId);
  }
}

function buildUrl(year: string, offset: number): string {
  const searchParams = new URLSearchParams({ page: "touren", selected_jahr: year });
  if (offset > 0) {
    searchParams.set("offset", String(offset));
  }
  return `${BASE_URL}?${searchParams.toString()}`;
}

export interface ScrapeParams {
  year: string;
}

export async function scrapeTours(
  { year }: ScrapeParams,
  onProgress?: (loaded: number, total: number | null) => void,
): Promise<Tour[]> {
  // Kill switch for environments that must never contact sac-uto.ch, such as the
  // browser tests (see playwright.config.ts). Fails like an upstream outage.
  if (process.env.SCRAPE_DISABLED === "1") {
    throw new UpstreamError("Scraping is disabled (SCRAPE_DISABLED=1)", 503);
  }
  // With the read-only Redis token (dev server, previews), a scrape could never be
  // cached, nor could the on-demand scrape lock, so every request would scrape again.
  if (redisReadOnly) {
    throw new UpstreamError("Scraping is disabled: Redis is read-only here, so the result could not be stored", 503);
  }

  const allTours: Tour[] = [];
  let offset = 0;
  let total: number | null = null;
  let pagesLoaded = 0;
  const yearNum = parseInt(year, 10); // parseTourRows needs an integer; buildUrl needs the original string

  while (true) {
    const html = await fetchPage(buildUrl(year, offset));
    if (!html) {
      throw new UpstreamError("Upstream request failed", 502);
    }

    total ??= getTotalCount(html);
    let tours = parseTourRows(html, yearNum);

    // SAC occasionally returns empty pages transiently.
    // Retry empty pages when: total is known and we're short of it, OR total is unknown (fallback if total parsing fails).
    if (tours.length === 0 && (total === null || allTours.length < total)) {
      for (let retry = 1; retry <= EMPTY_PAGE_RETRIES; retry++) {
        // eslint-disable-next-line no-console
        console.log(`Scrape ${year} offset=${offset}: empty page, retry ${retry}/${EMPTY_PAGE_RETRIES}`);
        await sleep(RETRY_DELAY_MS);
        const retryHtml = await fetchPage(buildUrl(year, offset));
        if (retryHtml) {
          total ??= getTotalCount(retryHtml);
          tours = parseTourRows(retryHtml, yearNum);
          if (tours.length > 0) {
            break;
          }
        }
      }
    }

    // eslint-disable-next-line no-console
    console.log(
      `Scrape ${year} offset=${offset}: found ${tours.length} tours, total=${total}, allTours=${allTours.length}`,
    );

    if (tours.length > 0) {
      pagesLoaded++;
      onProgress?.(pagesLoaded, total !== null ? Math.ceil(total / PAGE_SIZE) : null);
      allTours.push(...tours);
    } else {
      // After retries, trust the empty page and stop
      break;
    }

    // If we've reached the total count, stop
    if (total !== null && allTours.length >= total) {
      break;
    }

    offset += PAGE_SIZE;
    if (offset > MAX_OFFSET) {
      break;
    }

    await sleep(DELAY_BETWEEN_PAGES_MS);
  }

  // A page that stays empty after retries ends the loop early. Returning that partial
  // list would let callers overwrite complete cached data (permanently for past years),
  // so fail instead and keep whatever is cached.
  if (total !== null && total - allTours.length > allowedShortfall(total)) {
    throw new UpstreamError(`Incomplete scrape for ${year}: got ${allTours.length} of ${total} tours`, 502);
  }

  return allTours;
}
