/**
 * Calendar export: .ics files (RFC 5545) and Google Calendar "add event" links for a
 * tour and its registration start. Builds strings only; the browser download lives in
 * src/app/components/IcsButton.tsx.
 */
import { parseDateString } from "@/lib/dates";
import type { Tour } from "@/lib/types";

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

/**
 * Words written into calendar entries, in the visitor's language (see calendarEntry in
 * src/lib/i18n). The tour's own title and detail texts stay as SAC wrote them.
 */
export interface CalendarEntryLabels {
  /** Before the detail page URL in Google Calendar's description, e.g. "Details". */
  details: string;
  /** Before the title of the registration reminder, e.g. "Anmeldung". */
  registration: string;
  /** Text of the reminder's alarm, e.g. "Anmeldung öffnet". */
  registrationOpens: string;
}

/** Builds the `details` string for Google Calendar events (detail URL first, then description). */
function buildDetailsParam(labels: CalendarEntryLabels, detailUrl: string | null, description?: string): string {
  return [detailUrl ? `${labels.details}: ${detailUrl}` : null, description].filter(Boolean).join("\n\n");
}

/**
 * Build a Google Calendar "Add event" URL for the tour's main event.
 */
export function buildGoogleCalendarUrl(labels: CalendarEntryLabels, tour: Tour, description?: string): string {
  const start = parseDateString(tour.start_date);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + tour.duration_days);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: tour.title,
    dates: `${icsDate(start)}/${icsDate(end)}`,
  });
  const details = buildDetailsParam(labels, tour.detail_url, description);
  if (details) {
    params.set("details", details);
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Build a Google Calendar "Add event" URL for the registration reminder.
 */
export function buildGoogleCalendarRegistrationUrl(
  labels: CalendarEntryLabels,
  tour: Tour,
  registrationDate: string,
  description?: string,
): string {
  const regStart = parseDateString(registrationDate);
  const regEnd = new Date(regStart.getFullYear(), regStart.getMonth(), regStart.getDate() + 1);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `${labels.registration}: ${tour.title}`,
    dates: `${icsDate(regStart)}/${icsDate(regEnd)}`,
  });
  const details = buildDetailsParam(labels, tour.detail_url, description);
  if (details) {
    params.set("details", details);
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/**
 * Generate an ICS (iCalendar) string for a tour as a full-day event.
 */
export function generateIcs(
  labels: CalendarEntryLabels,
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
      `SUMMARY:${escapeIcs(labels.registration)}: ${escapeIcs(tour.title)}`,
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
      `DESCRIPTION:${escapeIcs(labels.registrationOpens)}`,
      // Absolute UTC trigger: midnight Europe/Zurich on the registration date.
      `TRIGGER;VALUE=DATE-TIME:${zurichMidnightUtcIcs(registrationDate)}`,
      "END:VALARM",
      "END:VEVENT",
    );
  }

  lines.push("END:VCALENDAR");
  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}

/** File name for a tour's .ics download, e.g. "piz-pal---biancograt.ics" for "Piz Palü, Biancograt". */
export function icsFileName(title: string): string {
  return `${tourSlug(title, 60)}.ics`;
}
