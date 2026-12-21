import type { TourStatus } from "@/lib/types";

export const EVENT_TYPE_TOUR = "Tour" as const;
export const EVENT_TYPE_KURS = "Kurs" as const;

export const TOUR_TYPES = [
  { value: "Ak", label: "Alpinklettern" },
  { value: "Aw", label: "Alpinwandern (T4–T6)" },
  { value: "Aa", label: "Andere Anlässe" },
  { value: "Ek", label: "Eisklettern" },
  { value: "Ht", label: "Hochtour" },
  { value: "It", label: "Integrative Tour" },
  { value: "JX", label: "Jugend-Andere Anlässe" },
  { value: "JB", label: "Jugend-Bouldern" },
  { value: "JE", label: "Jugend-Eisklettern" },
  { value: "JH", label: "Jugend-Hochtour" },
  { value: "JK", label: "Jugend-Klettern" },
  { value: "JS", label: "Jugend-Skitour" },
  { value: "Ks", label: "Klettersteigtour" },
  { value: "Mb", label: "Mountainbiketour" },
  { value: "Ss", label: "Schneeschuhtour" },
  { value: "Sk", label: "Skitour" },
  { value: "Sb", label: "Snowboardtour" },
  { value: "Sp", label: "Sport-/Plaisirklettern" },
  { value: "Tr", label: "Trailrun" },
  { value: "Wa", label: "Wandern (T1–T3)" },
] as const;

export const EVENT_TYPES = [
  { value: "Tour", label: "Tour" },
  { value: "Kurs", label: "Kurs" },
] as const;

export const GROUP_DELIMITER = "|";

/** Special group value meaning "applies to all groups" (not a selectable filter option). */
export const SPECIAL_GROUP_ALLE = "Alle";

export const GROUPS = [
  { value: "Jugend", label: "Jugend" },
  { value: "Jung-Alpinist/innen", label: "Jung-Alpinist/innen" },
  { value: "Alpinist/innen", label: "Alpinist/innen" },
  { value: "Senior/innen", label: "Senior/innen" },
] as const;

/**
 * Year constants for the historical backfill range.
 * STARTUP_YEAR is captured at module load to ensure consistent behavior
 * if the app remains running across year boundaries.
 */
const STARTUP_YEAR = new Date().getFullYear();
const HISTORY_START_YEAR = 2013;
const HISTORY_END_YEAR = STARTUP_YEAR + 1;

/**
 * All years from HISTORY_START_YEAR to HISTORY_END_YEAR.
 * Used for initial full historical scrape. Calculated once at app startup.
 */
export const YEARS = Array.from({ length: HISTORY_END_YEAR + 1 - HISTORY_START_YEAR }, (_, i) =>
  String(HISTORY_START_YEAR + i),
);

/** First and last year of YEARS (2013 and next year). */
export const FIRST_YEAR = String(HISTORY_START_YEAR);
export const LAST_YEAR = String(HISTORY_END_YEAR);

/**
 * Total count of historical years. Cached to avoid repeated length calculations.
 */
export const HISTORICAL_YEARS_COUNT = YEARS.length;

/**
 * Get years to scrape for regular updates (current and next year).
 * Use this after the initial historical scrape is complete.
 */
export function getRegularUpdateScrapeTasks(): Array<{ year: string }> {
  const now = new Date();
  const currentYear = now.getFullYear();
  return [{ year: String(currentYear) }, { year: String(currentYear + 1) }];
}

/** Number of rows to display per page in the tours table */
export const TABLE_ROWS_PER_PAGE = 20;

/** Text color classes for the status marks; each passes 3:1 against the surface and rock-50 in both color schemes. */
export const STATUS_COLORS: Record<TourStatus, string> = {
  open: "text-status-open",
  full_or_cancelled: "text-status-full",
  not_yet_open: "text-rock-500",
  unknown: "text-rock-500",
};

export const STATUS_LABELS: Record<TourStatus, string> = {
  open: "Offen",
  full_or_cancelled: "Voll/Abgesagt",
  not_yet_open: "Nicht offen",
  unknown: "Unbekannt",
};

/** Screen-reader-friendly labels (no slash, reads naturally in TTS). */
export const STATUS_ARIA_LABELS: Record<TourStatus, string> = {
  open: "Offen",
  full_or_cancelled: "Voll oder Abgesagt",
  not_yet_open: "Nicht offen",
  unknown: "Unbekannt",
};

/**
 * Known difficulty scales, each listing its values in ascending order.
 * Range comparisons (e.g. "WS to ZS") are only meaningful within one scale.
 */
export const DIFFICULTY_SCALES = [
  {
    id: "alpine",
    label: "SAC-Hochtourenskala",
    values: ["L", "WS-", "WS", "WS+", "ZS-", "ZS", "ZS+", "S-", "S", "S+", "SS"],
  },
  { id: "hiking", label: "SAC-Wanderskala", values: ["T1", "T2", "T3", "T4", "T5", "T6"] },
  { id: "uiaa", label: "UIAA-Kletterskala", values: ["I", "II", "III", "IV", "V", "VI"] },
  {
    id: "french",
    label: "Französische Kletterskala",
    values: ["3a", "3b", "3c", "4a", "4b", "4c", "5a", "5b", "5c", "6a", "6a+", "6b", "6b+", "6c", "6c+", "7a"],
  },
  { id: "via_ferrata", label: "Klettersteigskala", values: ["K1", "K2", "K3", "K4", "K5", "K6"] },
  { id: "course", label: "Kursschwierigkeit", values: ["KSI", "KSII", "KSIII", "KSIV", "KSV"] },
  { id: "snowshoe", label: "SAC-Schneeschuhskala", values: ["WT1", "WT2", "WT3", "WT4", "WT5"] },
  { id: "mountainbike", label: "Singletrail-Skala", values: ["S0", "S1", "S2", "S3"] },
  {
    id: "ice",
    label: "Eiskletterskala",
    values: [
      "Wi1-I",
      "Wi1-II",
      "Wi1-III",
      "Wi1-IV",
      "Wi2-I",
      "Wi2-II",
      "Wi2-III",
      "Wi2-IV",
      "Wi3-I",
      "Wi3-II",
      "Wi3-III",
      "Wi3-IV",
      "Wi4-I",
      "Wi4-II",
      "Wi4-III",
      "Wi4-IV",
      "Wi5-I",
      "Wi5-II",
      "Wi5-III",
      "Wi5-IV",
    ],
  },
] as const satisfies ReadonlyArray<{ id: string; label: string; values: readonly string[] }>;

/** Known difficulty values in ascending order, grouped by scale. */
export const DIFFICULTY_ORDER: readonly string[] = DIFFICULTY_SCALES.flatMap((scale) => scale.values);

/**
 * Rate limits in requests per minute per client.
 * - mcp: any MCP tool call.
 * - mcpDetails: get_tour_details, stricter because a cache miss fetches from sac-uto.ch.
 * - tourDetailApi: the website's /api/tour-detail route. Generous for people opening
 *   export menus; only meant to stop scripts.
 * - auth: every request that signs in, creates or changes an account. One sign-in
 *   takes two requests.
 * - favorites: adding or removing a favorite. Generous for someone starring many
 *   tours in a row; only meant to stop scripts.
 * - session: reading the account or its favorites with a session cookie. Every page
 *   reads the account once, so this only stops scripts that spend Redis commands
 *   with made-up cookies.
 */
export const RATE_LIMITS = {
  mcp: 60,
  mcpDetails: 10,
  tourDetailApi: 30,
  auth: 10,
  favorites: 60,
  session: 60,
} as const;
