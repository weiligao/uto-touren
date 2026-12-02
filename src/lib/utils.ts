import { DIFFICULTY_ORDER } from "@/lib/constants";
import type { Tour } from "@/lib/types";

const DIFFICULTY_RANK = new Map(DIFFICULTY_ORDER.map((d, i) => [d, i]));

const KURS_RE = /^KS(I{1,3}|IV|V)$/;

/** Returns true if the difficulty value is a Kurs difficulty (KSI, KSII, KSIII, KSIV, KSV). */
export function isKurs(difficulty: string): boolean {
  return KURS_RE.test(difficulty);
}

/** Sort comparator for difficulty filter chips: known values in scale order, unknowns alphabetically at the end. */
export function compareDifficulties(a: string, b: string): number {
  const ra = DIFFICULTY_RANK.get(a) ?? Number.MAX_SAFE_INTEGER;
  const rb = DIFFICULTY_RANK.get(b) ?? Number.MAX_SAFE_INTEGER;
  if (ra !== rb) {
    return ra - rb;
  }
  return a.localeCompare(b);
}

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

/**
 * Parse duration string like "2 Tage" or "1 Tag" into number of days.
 */
export function parseDuration(duration: string): number {
  const match = duration.match(/(\d+)/);
  return match?.[1] ? parseInt(match[1], 10) : 1;
}

const DATE_FORMAT = new Intl.DateTimeFormat("de-CH", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

/** Parse a YYYY-MM-DD date string as a local-time Date, avoiding UTC midnight shifting. */
export function parseDateString(s: string): Date {
  // Missing parts become NaN, giving an Invalid Date as before for malformed input.
  const [y = NaN, m = NaN, d = NaN] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(startDate: string | null, fallback: string): string {
  if (!startDate) {
    return fallback;
  }
  return DATE_FORMAT.format(parseDateString(startDate));
}

export function formatDuration(days: number): string {
  return days === 1 ? "1 Tag" : `${days} Tage`;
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

/** Fallback to 'Unbekannt' (unknown) if value is empty or falsy. */
export function unknownIfEmpty(value: string): string {
  return value || "Unbekannt";
}

/**
 * Parse a comma-separated leader string into an array of individual leader names.
 * Splits by comma, trims whitespace, and filters out empty entries.
 */
export function parseLeaders(leaderString: string): string[] {
  return leaderString
    .split(",")
    .map((leader) => leader.trim())
    .filter((leader) => leader.length > 0);
}

/** Format array of groups as comma-separated string, falling back to 'Unbekannt' if empty. */
export function formatGroups(groups: string[]): string {
  return unknownIfEmpty(groups.join(", "));
}

function icsDate(dt: Date): string {
  const y = dt.getFullYear();
  const mo = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}${mo}${d}`;
}

/** Slugify a tour title for use in UIDs and filenames. */
function tourSlug(title: string, maxLen: number): string {
  return title
    .replace(/[^a-z0-9]/gi, "-")
    .toLowerCase()
    .slice(0, maxLen);
}

/**
 * Escape a TEXT value per RFC 5545 §3.3.11. Line breaks of any style (CRLF, CR, LF)
 * become a literal "\n"; a raw CR would otherwise end the content line early.
 */
function escapeIcs(s: string): string {
  return s
    .replace(/\r\n?/g, "\n")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

/**
 * Returns the UTC ICS datetime string (YYYYMMDDTHHmmssZ) for midnight
 * Europe/Zurich on the given YYYY-MM-DD date, correctly accounting for DST.
 */
function zurichMidnightUtcIcs(dateStr: string): string {
  const [y = NaN, m = NaN, d = NaN] = dateStr.split("-").map(Number);
  // Probe at noon UTC to determine the Zurich UTC offset on this calendar day.
  const probe = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const zurichNoonHour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Zurich",
      hour: "numeric",
      hour12: false,
    }).format(probe),
  );
  // offset = zurichNoonHour - 12 (e.g. UTC+1 → 13, UTC+2 → 14)
  const offsetHours = zurichNoonHour - 12;
  const midnight = new Date(Date.UTC(y, m - 1, d, -offsetHours, 0, 0));
  const dy = midnight.getUTCFullYear();
  const dm = String(midnight.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(midnight.getUTCDate()).padStart(2, "0");
  const dh = String(midnight.getUTCHours()).padStart(2, "0");
  return `${dy}${dm}${dd}T${dh}0000Z`;
}

/** UTC date-time in ICS form (YYYYMMDDTHHmmssZ), e.g. for DTSTAMP. */
function icsUtcDateTime(dt: Date): string {
  return `${dt.toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
}

// Module-level singletons — avoids allocating a new encoder/decoder per line fold.
const _icsEncoder = new TextEncoder();
const _icsDecoder = new TextDecoder();

/**
 * Fold an ICS content line per RFC 5545 §3.1.
 * Lines longer than 75 octets are split; continuation lines begin with a single space.
 */
function foldIcsLine(line: string): string {
  const bytes = _icsEncoder.encode(line);
  if (bytes.length <= 75) {
    return line;
  }

  const parts: string[] = [];
  let pos = 0;
  let limit = 75;
  while (pos < bytes.length) {
    let end = Math.min(pos + limit, bytes.length);
    // Step back to avoid splitting a multi-byte UTF-8 sequence (continuation bytes are 10xxxxxx)
    // At end === bytes.length there is no next byte: treat it as a sequence start.
    while (end > pos && ((bytes[end] ?? 0) & 0xc0) === 0x80) {
      end--;
    }
    parts.push(_icsDecoder.decode(bytes.subarray(pos, end)));
    pos = end;
    limit = 74; // continuation lines: 1 byte for leading space + 74 content bytes = 75
  }
  return parts.join("\r\n ");
}

/** Builds the `details` string for Google Calendar events (detail URL first, then description). */
function buildDetailsParam(detailUrl: string | null, description?: string): string {
  return [detailUrl ? `Details: ${detailUrl}` : null, description].filter(Boolean).join("\n\n");
}

/**
 * Build a Google Calendar "Add event" URL for the tour's main event.
 */
export function buildGoogleCalendarUrl(tour: Tour, description?: string): string {
  const start = parseDateString(tour.start_date);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + tour.duration_days);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: tour.title,
    dates: `${icsDate(start)}/${icsDate(end)}`,
  });
  const details = buildDetailsParam(tour.detail_url, description);
  if (details) {
    params.set("details", details);
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Build a Google Calendar "Add event" URL for the registration reminder.
 */
export function buildGoogleCalendarRegistrationUrl(tour: Tour, registrationDate: string, description?: string): string {
  const regStart = parseDateString(registrationDate);
  const regEnd = new Date(regStart.getFullYear(), regStart.getMonth(), regStart.getDate() + 1);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Anmeldung: ${tour.title}`,
    dates: `${icsDate(regStart)}/${icsDate(regEnd)}`,
  });
  const details = buildDetailsParam(tour.detail_url, description);
  if (details) {
    params.set("details", details);
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Trigger a browser download of an ICS file for the given tour.
 */
export function downloadIcs(tour: Tour, description?: string, registrationDate?: string): void {
  const content = generateIcs(tour, description, registrationDate);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${tourSlug(tour.title, 60)}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generate an ICS (iCalendar) string for a tour as a full-day event.
 */
export function generateIcs(
  tour: Tour,
  description?: string,
  registrationDate?: string,
  now: Date = new Date(),
): string {
  // DTSTAMP is required in every VEVENT (RFC 5545 §3.6.1); some clients reject files without it.
  const dtstamp = `DTSTAMP:${icsUtcDateTime(now)}`;
  // start_date is stored as YYYY-MM-DD — parse as local date to avoid UTC shifting.
  const start = parseDateString(tour.start_date);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + tour.duration_days);
  const slug = tourSlug(tour.title, 40);
  const uid = `${icsDate(start)}-${slug}@uto-touren`;

  // Compute registration event identifiers upfront so they can be cross-referenced.
  const regStart = registrationDate ? parseDateString(registrationDate) : null;
  const regUid = regStart ? `anmeldung-${icsDate(regStart)}-${slug}@uto-touren` : null;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//UtoTouren//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    dtstamp,
    `DTSTART;VALUE=DATE:${icsDate(start)}`,
    `DTEND;VALUE=DATE:${icsDate(end)}`,
    `SUMMARY:${escapeIcs(tour.title)}`,
  ];

  if (description) {
    lines.push(`DESCRIPTION:${escapeIcs(description)}`);
  }
  if (tour.detail_url) {
    lines.push(`URL:${tour.detail_url}`);
  }
  if (regUid) {
    lines.push(`RELATED-TO;RELTYPE=CHILD:${regUid}`);
  }
  lines.push("END:VEVENT");

  if (registrationDate && regStart && regUid) {
    const regEnd = new Date(regStart.getFullYear(), regStart.getMonth(), regStart.getDate() + 1);
    lines.push(
      "BEGIN:VEVENT",
      `UID:${regUid}`,
      dtstamp,
      `DTSTART;VALUE=DATE:${icsDate(regStart)}`,
      `DTEND;VALUE=DATE:${icsDate(regEnd)}`,
      `SUMMARY:Anmeldung: ${escapeIcs(tour.title)}`,
      `RELATED-TO;RELTYPE=PARENT:${uid}`,
    );
    if (description) {
      lines.push(`DESCRIPTION:${escapeIcs(description)}`);
    }
    if (tour.detail_url) {
      lines.push(`URL:${tour.detail_url}`);
    }
    lines.push(
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Anmeldung öffnet",
      // Absolute UTC trigger: midnight Europe/Zurich on the registration date.
      `TRIGGER;VALUE=DATE-TIME:${zurichMidnightUtcIcs(registrationDate)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}
