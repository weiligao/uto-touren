/**
 * Calendar dates: parsing the German dates on sac-uto.ch and working with the
 * YYYY-MM-DD strings tours are stored with. Pure; runs on the server and in the browser.
 */

/** Full German month names, January first. */
const GERMAN_MONTH_NAMES = [
  "januar",
  "februar",
  "märz",
  "april",
  "mai",
  "juni",
  "juli",
  "august",
  "september",
  "oktober",
  "november",
  "dezember",
] as const;

/**
 * Month index (0 = January) of a German month name or abbreviation, as sac-uto.ch
 * writes them in listings and detail pages: "Jan", "März", "Jun", "Juni", "Jul",
 * "Juli", "Sep", "Sept", "September" … in any case, with or without a trailing
 * period. Accepts at least three letters that begin a full month name; anything else
 * (e.g. "Ju", "Julix") returns null. Used by every parser, so they all accept the
 * same spellings.
 */
export function germanMonthIndex(name: string): number | null {
  const key = name.toLowerCase().replace(/\.$/, "");
  if (key.length < 3) {
    return null;
  }
  const index = GERMAN_MONTH_NAMES.findIndex((full) => full.startsWith(key));
  return index === -1 ? null : index;
}

/**
 * Local date for a calendar day, or null if that day doesn't exist (e.g. 31 June or
 * 29 February in a common year). `new Date` would silently roll over into the next month.
 */
export function calendarDate(year: number, monthIndex: number, day: number): Date | null {
  const date = new Date(year, monthIndex, day);
  return date.getMonth() === monthIndex && date.getDate() === day ? date : null;
}

/**
 * Parse a German date string like "Fr 12. Jun." or "Fr 6. März" into a Date object.
 * Requires the year to be provided separately. Returns null for an unknown month or
 * a day that doesn't exist.
 */
export function parseGermanDate(dateStr: string, year: number): Date | null {
  const match = dateStr.match(/(\d+)\.\s*([A-Za-zÄäÖöÜü]+)/);
  if (!match?.[1] || !match[2]) {
    return null;
  }
  const month = germanMonthIndex(match[2]);
  if (month === null) {
    return null;
  }
  return calendarDate(year, month, parseInt(match[1], 10));
}

/** Parse a YYYY-MM-DD date string as a local-time Date, avoiding UTC midnight shifting. */
export function parseDateString(s: string): Date {
  // Missing parts become NaN, giving an Invalid Date as before for malformed input.
  const [y = NaN, m = NaN, d = NaN] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Returns the ordered array of JS day-of-week indices (0=Sun, 1=Mon … 6=Sat)
 * for every calendar day covered by a tour (start_date inclusive, +durationDays exclusive).
 */
export function getTourWeekdays(startDate: string, durationDays: number): number[] {
  const start = parseDateString(startDate);
  const days: number[] = [];
  for (let i = 0; i < durationDays; i++) {
    days.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i).getDay());
  }
  return days;
}

/** Today's date (YYYY-MM-DD) in Zurich, where the tours take place. */
export function todayInZurich(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(now);
}
