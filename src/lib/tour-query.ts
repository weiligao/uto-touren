/**
 * Server-side tour filtering, sorting and paging for the MCP endpoint.
 *
 * Mirrors the website's filter semantics (see useFilterState) where they overlap,
 * but is built for free-text agent queries: title and leader match as
 * case- and accent-insensitive substrings, and difficulty can be a range
 * within one scale.
 */
import { DIFFICULTY_SCALES, EVENT_TYPE_KURS, SPECIAL_GROUP_ALLE, TOUR_TYPES } from "@/lib/constants";
import type { Tour, TourStatus } from "@/lib/types";
import { getTourWeekdays, isKurs, parseDateString, parseLeaders } from "@/lib/utils";

export interface TourQuery {
  /** Inclusive lower bound on start_date (YYYY-MM-DD). */
  dateFrom?: string;
  /** Inclusive upper bound on start_date (YYYY-MM-DD). */
  dateTo?: string;
  tourTypes?: string[];
  eventType?: "Tour" | "Kurs";
  groups?: string[];
  statuses?: TourStatus[];
  difficulties?: string[];
  difficultyMin?: string;
  difficultyMax?: string;
  durationMin?: number;
  durationMax?: number;
  /** JS day-of-week indices (0=Sun … 6=Sat); every day of the tour must be one of them. */
  weekdays?: number[];
  title?: string;
  leader?: string;
  sort?: "asc" | "desc";
  limit: number;
  offset: number;
}

/** A tour as returned to MCP clients. */
interface TourResult {
  start_date: string;
  end_date: string;
  date_label: string;
  duration_days: number;
  title: string;
  tour_type: string;
  tour_type_label: string | null;
  event_type: "Tour" | "Kurs";
  difficulty: string;
  groups: string[];
  leaders: string[];
  status: TourStatus;
  detail_url: string | null;
}

export interface TourQueryResult {
  total: number;
  offset: number;
  limit: number;
  next_offset: number | null;
  tours: TourResult[];
}

/** Thrown for queries that are well-formed but cannot be answered (e.g. a cross-scale difficulty range). */
export class InvalidQueryError extends Error {}

const TOUR_TYPE_LABELS = new Map<string, string>(TOUR_TYPES.map((t) => [t.value, t.label]));

/** Maps each known difficulty to its scale id and rank within that scale. */
const DIFFICULTY_POSITION = new Map<string, { scale: string; rank: number }>(
  DIFFICULTY_SCALES.flatMap((scale) => scale.values.map((value, rank) => [value, { scale: scale.id, rank }] as const)),
);

/** Lowercase and strip diacritics, so "Palü" and "palu" compare equal. */
export function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

/**
 * Normalized title/leader per tour. Keyed weakly on the cached Tour objects, which are
 * reused across requests, so repeated searches skip re-normalizing thousands of strings.
 */
const normalizedCache = new WeakMap<Tour, { title: string; leader: string }>();

function normalizedFields(tour: Tour): { title: string; leader: string } {
  let entry = normalizedCache.get(tour);
  if (!entry) {
    entry = { title: normalizeText(tour.title), leader: normalizeText(tour.leader) };
    normalizedCache.set(tour, entry);
  }
  return entry;
}

/** Today's date (YYYY-MM-DD) in Zurich, where the tours take place. */
export function todayInZurich(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(now);
}

function addDays(isoDate: string, days: number): string {
  const d = parseDateString(isoDate);
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Build a predicate for the difficulty range, or null if no range was requested.
 * Throws InvalidQueryError for unknown values or bounds from different scales.
 */
function buildDifficultyRange(min?: string, max?: string): ((difficulty: string) => boolean) | null {
  if (!min && !max) {
    return null;
  }
  const lo = min ? DIFFICULTY_POSITION.get(min) : undefined;
  const hi = max ? DIFFICULTY_POSITION.get(max) : undefined;
  if (min && !lo) {
    throw new InvalidQueryError(`Unknown difficulty_min "${min}". Use get_reference_data for valid values.`);
  }
  if (max && !hi) {
    throw new InvalidQueryError(`Unknown difficulty_max "${max}". Use get_reference_data for valid values.`);
  }
  if (lo && hi && lo.scale !== hi.scale) {
    throw new InvalidQueryError(`difficulty_min "${min}" and difficulty_max "${max}" are on different scales.`);
  }
  const bound = lo ?? hi;
  if (!bound) {
    return null;
  }
  const scale = bound.scale;
  return (difficulty) => {
    const pos = DIFFICULTY_POSITION.get(difficulty);
    if (pos?.scale !== scale) {
      return false;
    }
    return (!lo || pos.rank >= lo.rank) && (!hi || pos.rank <= hi.rank);
  };
}

function toResult(tour: Tour): TourResult {
  return {
    start_date: tour.start_date,
    end_date: addDays(tour.start_date, tour.duration_days - 1),
    date_label: tour.date,
    duration_days: tour.duration_days,
    title: tour.title,
    tour_type: tour.tour_type,
    tour_type_label: TOUR_TYPE_LABELS.get(tour.tour_type) ?? null,
    event_type: isKurs(tour.difficulty) ? "Kurs" : "Tour",
    difficulty: tour.difficulty,
    groups: tour.group,
    leaders: parseLeaders(tour.leader),
    status: tour.status,
    detail_url: tour.detail_url,
  };
}

/** Filter, sort and page tours. Throws InvalidQueryError for unanswerable queries. */
export function queryTours(tours: Tour[], query: TourQuery): TourQueryResult {
  const tourTypes = query.tourTypes?.length ? new Set(query.tourTypes) : null;
  const groups = query.groups?.length ? new Set(query.groups) : null;
  const statuses = query.statuses?.length ? new Set(query.statuses) : null;
  const difficulties = query.difficulties?.length ? new Set(query.difficulties) : null;
  const weekdays = query.weekdays?.length ? new Set(query.weekdays) : null;
  const inDifficultyRange = buildDifficultyRange(query.difficultyMin, query.difficultyMax);
  const title = query.title ? normalizeText(query.title) : null;
  const leader = query.leader ? normalizeText(query.leader) : null;

  const matches = tours.filter((tour) => {
    if (query.dateFrom && tour.start_date < query.dateFrom) {
      return false;
    }
    if (query.dateTo && tour.start_date > query.dateTo) {
      return false;
    }
    if (tourTypes && !tourTypes.has(tour.tour_type)) {
      return false;
    }
    if (query.eventType && (query.eventType === EVENT_TYPE_KURS) !== isKurs(tour.difficulty)) {
      return false;
    }
    // Same rule as the website: tours for "Alle" match every group filter.
    if (groups && !tour.group.includes(SPECIAL_GROUP_ALLE) && !tour.group.some((g) => groups.has(g))) {
      return false;
    }
    if (statuses && !statuses.has(tour.status)) {
      return false;
    }
    if (difficulties && !difficulties.has(tour.difficulty)) {
      return false;
    }
    if (inDifficultyRange && !inDifficultyRange(tour.difficulty)) {
      return false;
    }
    if (query.durationMin !== undefined && tour.duration_days < query.durationMin) {
      return false;
    }
    if (query.durationMax !== undefined && tour.duration_days > query.durationMax) {
      return false;
    }
    if (weekdays && !getTourWeekdays(tour.start_date, tour.duration_days).every((d) => weekdays.has(d))) {
      return false;
    }
    if (title && !normalizedFields(tour).title.includes(title)) {
      return false;
    }
    if (leader && !normalizedFields(tour).leader.includes(leader)) {
      return false;
    }
    return true;
  });

  const direction = query.sort === "desc" ? -1 : 1;
  matches.sort((a, b) => direction * (a.start_date.localeCompare(b.start_date) || a.title.localeCompare(b.title)));

  const page = matches.slice(query.offset, query.offset + query.limit);
  const nextOffset = query.offset + page.length;
  return {
    total: matches.length,
    offset: query.offset,
    limit: query.limit,
    next_offset: nextOffset < matches.length ? nextOffset : null,
    tours: page.map(toResult),
  };
}

/**
 * Recalculate `isPast` against today's date in Zurich. The flag stored with each
 * tour was set when it was scraped (up to a day earlier, or longer for a page left
 * open), so a tour starting today could still show as upcoming. Same rule as the
 * scraper: a tour counts as past from its start date. Tours whose flag is already
 * right are returned as the same objects, so memoization keyed on them keeps working.
 */
export function withCurrentIsPast(tours: Tour[], today: string = todayInZurich()): Tour[] {
  return tours.map((tour) => {
    const isPast = tour.start_date <= today;
    return tour.isPast === isPast ? tour : { ...tour, isPast };
  });
}
