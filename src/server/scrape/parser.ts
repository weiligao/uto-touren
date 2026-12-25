import "server-only";
import { GROUP_DELIMITER } from "@/lib/constants";
import type { Tour, TourStatus } from "@/lib/types";
import { parseGermanDate } from "@/lib/dates";
import { parseDuration } from "@/lib/utils";
import { findAll, parseHtml } from "@/server/html";
import { getAttributeValue, textContent } from "domutils";

const SAC_BASE = "https://sac-uto.ch";

// Cell indices in the scraped HTML table
const CELL = {
  DATE: 0,
  TOUR_TYPE: 1,
  DIFFICULTY: 3,
  DURATION: 4,
  GROUP: 5,
  TITLE: 7,
  LEADER: 10,
  MIN_LENGTH: 11,
} as const;

/** Parse pipe-delimited group string into array of trimmed group names. */
function parseGroups(groupString: string): string[] {
  return groupString
    .split(GROUP_DELIMITER)
    .map((g) => g.trim())
    .filter((g) => !!g);
}

/** Format a local Date as YYYY-MM-DD. */
function toIsoDate(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function parseStatus(className: string): TourStatus {
  if (className.includes("status_2") || className.includes("status_3")) {
    return "full_or_cancelled";
  }
  if (className.includes("without_register")) {
    return "not_yet_open";
  }
  if (className.includes("status_0") || className.includes("status_1")) {
    return "open";
  }
  return "unknown";
}

/** Absolute https URL on sac-uto.ch for the title cell's link, or null. */
function parseDetailUrl(href: string | undefined): string | null {
  if (!href) {
    return null;
  }
  const url = href.startsWith("/") ? `${SAC_BASE}${href}` : href;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.hostname !== "sac-uto.ch" && !parsed.hostname.endsWith(".sac-uto.ch")) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export function parseTourRows(html: string, year: number): Tour[] {
  const tours: Tour[] = [];

  const todayString = toIsoDate(new Date());

  for (const row of findAll("table tr", parseHtml(html))) {
    const cells = findAll("td", row);
    const dateCell = cells[CELL.DATE];
    const titleCell = cells[CELL.TITLE];
    if (cells.length < CELL.MIN_LENGTH || !dateCell || !titleCell) {
      continue;
    }
    const link = findAll("a", titleCell)[0];

    const text = cells.map((c) => textContent(c).trim());
    // Rows are at least CELL.MIN_LENGTH long (checked above); "" guards the type.
    const cell = (index: number): string => text[index] ?? "";

    const dateStr = cell(CELL.DATE);
    const startDate = parseGermanDate(dateStr, year);
    if (!startDate) {
      continue;
    } // Skip tours with unparseable dates

    const isoStartDate = toIsoDate(startDate);
    tours.push({
      date: dateStr,
      start_date: isoStartDate,
      isPast: isoStartDate <= todayString,
      duration_days: parseDuration(cell(CELL.DURATION)),
      tour_type: cell(CELL.TOUR_TYPE),
      difficulty: cell(CELL.DIFFICULTY),
      group: parseGroups(cell(CELL.GROUP)),
      title: cell(CELL.TITLE),
      leader: cell(CELL.LEADER),
      status: parseStatus(getAttributeValue(dateCell, "class") ?? ""),
      detail_url: parseDetailUrl(link && getAttributeValue(link, "href")),
    });
  }

  return tours;
}

/**
 * Extract the total tour count from the SAC pagination indicator.
 * Two formats:
 * - Paginated (>50 results): "1 - 50 / 1288"
 * - Single page (≤50 results): just a number, e.g. " 3" before </form>
 * Returns null if neither format is found.
 */
export function getTotalCount(html: string): number | null {
  // Paginated format: "X - Y / N"
  const paginatedMatch = html.match(/\d+(?:&nbsp;|\s)*-(?:&nbsp;|\s)*\d+(?:&nbsp;|\s)*\/(?:&nbsp;|\s)*(\d+)/);
  if (paginatedMatch?.[1]) {
    return parseInt(paginatedMatch[1], 10);
  }
  // Single-page format: standalone number immediately before </form>...<div class="table-responsive">
  const singlePageMatch = html.match(/(\d+)\s*<\/form>[\s\S]*?<div class="table-responsive">/);
  if (singlePageMatch?.[1]) {
    return parseInt(singlePageMatch[1], 10);
  }
  return null;
}
