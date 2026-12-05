/**
 * Fetching and parsing of a single tour's detail page on sac-uto.ch.
 * Shared by the /api/tour-detail route and the MCP endpoint.
 */

import "server-only";
import { getCachedToursOnly } from "@/server/tours";
import { YEARS } from "@/lib/constants";
import type { TourDetail } from "@/lib/types";
import { calendarDate, germanMonthIndex } from "@/lib/dates";
import * as cheerio from "cheerio";
import { unstable_cache } from "next/cache";
import { FETCH_TIMEOUT_MS, SAC_FETCH_HEADERS } from "@/server/sac-fetch";

const ALLOWED_HOSTNAME = "sac-uto.ch";

/** Returns the parsed URL if it is an https URL on sac-uto.ch (or a subdomain), else null. */
export function validateDetailUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") {
      return null;
    }
    if (url.hostname !== ALLOWED_HOSTNAME && !url.hostname.endsWith(`.${ALLOWED_HOSTNAME}`)) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

/**
 * Parse the registration start date from the "Anmeldung" cell text.
 * Expects a string like "Online von Do 1. Jan. 2026 bis ..."
 * Returns a YYYY-MM-DD string or null.
 */
function parseRegistrationStart(text: string): string | null {
  const match = text.match(/von\s+(?:Mo|Di|Mi|Do|Fr|Sa|So)\s+(\d{1,2})\.\s+([A-Za-zÄäÖöÜüß]+)\.?\s+(\d{4})/);
  if (!match?.[1] || !match[2] || !match[3]) {
    return null;
  }
  const month = germanMonthIndex(match[2]);
  if (month === null) {
    return null;
  }
  const date = calendarDate(parseInt(match[3], 10), month, parseInt(match[1], 10));
  if (!date) {
    return null;
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Extract the text of the table cell that follows the label cell matching `label`
 * in the #droptours-detail table. Converts <br> tags to newlines.
 */
function extractLabelValue($: cheerio.CheerioAPI, label: string): string | null {
  let result: string | null = null;
  $("#droptours-detail td.touren_bold").each((_, el) => {
    if ($(el).text().trim() !== label) {
      return;
    }
    const td = $(el).next("td");
    // Replace <br> with newline before extracting text (cheerio .text() ignores <br>).
    const html = (td.html() ?? "").replace(/<br\s*\/?>/gi, "\n");
    const text = cheerio
      .load(html)("body")
      .text()
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    if (text) {
      result = text;
    }
    return false; // stop iterating
  });
  return result;
}

export const EMPTY_DETAIL: TourDetail = {
  route_details: null,
  additional_info: null,
  equipment: null,
  travel_route: null,
  accommodation: null,
  costs: null,
  registration_start: null,
};

/** Redirects followed per detail page, e.g. sac-uto.ch -> www.sac-uto.ch. */
const MAX_REDIRECTS = 3;

/**
 * Fetch a detail page, following redirects only within sac-uto.ch. fetch() would
 * otherwise follow them anywhere, so a redirect on SAC's side could make this server
 * request (and cache) a page from another host. Each target is checked with
 * validateDetailUrl before it is requested.
 */
async function fetchFromSac(url: string, signal: AbortSignal): Promise<Response> {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const resp = await fetch(current, { signal, headers: SAC_FETCH_HEADERS, redirect: "manual" });
    if (resp.status < 300 || resp.status >= 400) {
      return resp;
    }
    const location = resp.headers.get("location");
    let target: URL | null = null;
    try {
      target = location ? validateDetailUrl(new URL(location, current).href) : null;
    } catch {
      target = null;
    }
    if (!target) {
      throw new Error(`SAC detail page redirected outside sac-uto.ch (HTTP ${resp.status})`);
    }
    current = target.href;
  }
  throw new Error(`SAC detail page redirected more than ${MAX_REDIRECTS} times`);
}

async function fetchDetailUncached(url: string): Promise<TourDetail> {
  // Same kill switch as the scraper (see scrape/scraper.ts): environments such as the
  // browser tests must never contact sac-uto.ch, even if a test forgets to mock this
  // route. Rejects, so nothing is cached; callers map it to EMPTY_DETAIL.
  if (process.env.SCRAPE_DISABLED === "1") {
    throw new Error("Fetching tour details is disabled (SCRAPE_DISABLED=1)");
  }
  const controller = new AbortController();
  // The timeout covers the whole download, including the body, so a stalled response
  // cannot hold the function until maxDuration.
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  let html: string;
  try {
    const resp = await fetchFromSac(url, controller.signal);
    // Throw instead of returning EMPTY_DETAIL: unstable_cache does not store rejections,
    // so a temporary SAC outage is retried on the next request instead of caching
    // empty details for TOUR_DETAIL_CACHE_SECONDS. Callers map errors to EMPTY_DETAIL.
    if (!resp.ok) {
      throw new Error(`SAC detail page returned HTTP ${resp.status}`);
    }
    html = await resp.text();
  } finally {
    clearTimeout(timeoutId);
  }

  const $ = cheerio.load(html);
  const anmeldungRaw = extractLabelValue($, "Anmeldung");
  return {
    route_details: extractLabelValue($, "Route / Details"),
    additional_info: extractLabelValue($, "Zusatzinfo"),
    equipment: extractLabelValue($, "Ausrüstung"),
    travel_route: extractLabelValue($, "Reiseroute"),
    accommodation: extractLabelValue($, "Unterkunft / Verpflegung"),
    costs: extractLabelValue($, "Kosten"),
    registration_start: anmeldungRaw ? parseRegistrationStart(anmeldungRaw) : null,
  };
}

/**
 * How long a parsed detail page is reused before the next request fetches it again in the
 * background. One day, like the nightly refresh of the tour lists: edits on sac-uto.ch show
 * up within about a day, and SAC gets at most one request per opened tour per day.
 */
export const TOUR_DETAIL_CACHE_SECONDS = 86_400;

/** Fetch and parse a detail page, cached for TOUR_DETAIL_CACHE_SECONDS. */
export const cachedFetchDetail = unstable_cache(fetchDetailUncached, ["tour-detail"], {
  revalidate: TOUR_DETAIL_CACHE_SECONDS,
});

const KNOWN_YEARS = new Set(YEARS);

/**
 * Whether a detail URL belongs to a cached tour:
 * - "known": found in the cached tour data.
 * - "unknown": every year it could belong to was loaded, and it is not there.
 * - "unverifiable": not found, but at least one of those years is not cached
 *   (no Redis configured, Redis outage, or a year not yet backfilled).
 */
export type DetailUrlStatus = "known" | "unknown" | "unverifiable";

/**
 * Check a detail URL against the cached tour data. Restricting detail fetches to known
 * tours stops callers from fetching arbitrary sac-uto.ch pages or bypassing the detail
 * cache with varied query strings (e.g. "&x=1", "&x=2", ...). Uses the selected_jahr
 * parameter, when present, to load only that year. Never scrapes.
 */
export async function checkDetailUrl(url: URL): Promise<DetailUrlStatus> {
  const yearParam = url.searchParams.get("selected_jahr");
  const years = yearParam && KNOWN_YEARS.has(yearParam) ? [yearParam] : YEARS;
  // Parallel: a URL without selected_jahr may need every year, and on a cold instance
  // sequential Redis reads would add up.
  const perYear = await Promise.all(years.map((year) => getCachedToursOnly(year)));
  if (perYear.some((tours) => tours?.some((t) => t.detail_url === url.href))) {
    return "known";
  }
  return perYear.includes(null) ? "unverifiable" : "unknown";
}
