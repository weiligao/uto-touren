import { describe, expect, it } from "vitest";
import { getMessages } from "@/lib/i18n";
import { buildGoogleCalendarRegistrationUrl, buildGoogleCalendarUrl, generateIcs, icsFileName } from "./ics";

import type { Tour } from "./types";

const LABELS = getMessages("de").calendarEntry;

describe("generateIcs", () => {
  const baseTour: Tour = {
    date: "Fr 12. Jun.",
    start_date: "2026-06-12",
    duration_days: 3,
    tour_type: "Ht",
    difficulty: "L",
    group: ["Alpinist/innen"],
    title: "Matterhorn",
    leader: "Max Muster",
    status: "open",
    detail_url: "https://sac-uto.ch/de/touren/123",
    isPast: false,
  };

  it("includes required ICS structure", () => {
    const ics = generateIcs(LABELS, baseTour);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("END:VEVENT");
    expect(ics).toContain("END:VCALENDAR");
  });

  it("sets full-day DTSTART and exclusive DTEND", () => {
    const ics = generateIcs(LABELS, baseTour);
    expect(ics).toContain("DTSTART;VALUE=DATE:20260612");
    expect(ics).toContain("DTEND;VALUE=DATE:20260615"); // +3 days, exclusive
  });

  it("includes title as SUMMARY", () => {
    expect(generateIcs(LABELS, baseTour)).toContain("SUMMARY:Matterhorn");
  });

  it("includes URL when detail_url is set", () => {
    expect(generateIcs(LABELS, baseTour)).toContain("URL:https://sac-uto.ch/de/touren/123");
  });

  it("omits URL when detail_url is null", () => {
    expect(generateIcs(LABELS, { ...baseTour, detail_url: null })).not.toContain("URL:");
  });

  it("includes a DTSTAMP in UTC in every event (required by RFC 5545)", () => {
    const now = new Date("2026-03-05T14:07:09.123Z");
    const ics = generateIcs(LABELS, baseTour, undefined, "2026-01-10", now);
    const stamps = ics.split("\r\n").filter((l) => l.startsWith("DTSTAMP:"));
    expect(stamps).toEqual(["DTSTAMP:20260305T140709Z", "DTSTAMP:20260305T140709Z"]);
    expect((ics.match(/BEGIN:VEVENT/g) ?? []).length).toBe(2);
  });

  it("turns CR and CRLF line breaks into escaped newlines instead of raw CRs", () => {
    const ics = generateIcs(LABELS, baseTour, "Zeile 1\r\nZeile 2\rZeile 3");
    expect(ics.replace(/\r\n /g, "")).toContain("DESCRIPTION:Zeile 1\\nZeile 2\\nZeile 3");
    // Every CR in the file must be part of a CRLF line ending.
    expect(ics.replace(/\r\n/g, "")).not.toContain("\r");
  });

  it("escapes special characters in title", () => {
    const ics = generateIcs(LABELS, { ...baseTour, title: "Tour, with; special\\chars" });
    expect(ics).toContain("SUMMARY:Tour\\, with\\; special\\\\chars");
  });

  it("folds lines longer than 75 octets", () => {
    const longTitle = "A".repeat(80);
    const ics = generateIcs(LABELS, { ...baseTour, title: longTitle });
    // Each physical line must be at most 75 octets
    const lines = ics.split("\r\n");
    for (const line of lines) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it("folded lines are reassembled to original value", () => {
    const longTitle = "B".repeat(200);
    const ics = generateIcs(LABELS, { ...baseTour, title: longTitle });
    // Unfold: remove CRLF followed by a single space
    const unfolded = ics.replace(/\r\n /g, "");
    expect(unfolded).toContain(`SUMMARY:${longTitle}`);
  });

  it("does not fold short lines", () => {
    const ics = generateIcs(LABELS, baseTour);
    // "BEGIN:VCALENDAR" is 16 bytes — must appear as a single unbroken line
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).not.toMatch(/BEGIN:\r\n/);
  });

  it("includes DESCRIPTION when provided", () => {
    const ics = generateIcs(LABELS, baseTour, "Route / Details:\nCoole Tour\n\nZusatzinfo:\nMehr Infos");
    expect(ics).toContain("DESCRIPTION:Route / Details:\\nCoole Tour\\n\\nZusatzinfo:\\nMehr Infos");
  });

  it("omits DESCRIPTION when not provided", () => {
    expect(generateIcs(LABELS, baseTour)).not.toContain("DESCRIPTION:");
  });

  it("DESCRIPTION appears before URL", () => {
    const ics = generateIcs(LABELS, baseTour, "Details");
    const descPos = ics.indexOf("DESCRIPTION:");
    const urlPos = ics.indexOf("URL:");
    expect(descPos).toBeGreaterThan(-1);
    expect(descPos).toBeLessThan(urlPos);
  });

  describe("registration event", () => {
    const regDate = "2026-03-30";

    it("produces a second VEVENT when registrationDate is provided", () => {
      const ics = generateIcs(LABELS, baseTour, undefined, regDate);
      const count = (ics.match(/BEGIN:VEVENT/g) ?? []).length;
      expect(count).toBe(2);
    });

    it("registration VEVENT has correct DTSTART and SUMMARY", () => {
      const ics = generateIcs(LABELS, baseTour, undefined, regDate);
      expect(ics).toContain("DTSTART;VALUE=DATE:20260330");
      expect(ics).toContain("SUMMARY:Anmeldung: Matterhorn");
    });

    it("registration event is linked to tour event via RELATED-TO", () => {
      const ics = generateIcs(LABELS, baseTour, undefined, regDate);
      expect(ics).toContain("RELATED-TO;RELTYPE=CHILD:");
      expect(ics).toContain("RELATED-TO;RELTYPE=PARENT:");
    });

    it("registration event includes a VALARM", () => {
      const ics = generateIcs(LABELS, baseTour, undefined, regDate);
      expect(ics).toContain("BEGIN:VALARM");
      expect(ics).toContain("ACTION:DISPLAY");
      expect(ics).toContain("TRIGGER;VALUE=DATE-TIME:");
    });

    it("no second VEVENT when registrationDate is omitted", () => {
      const ics = generateIcs(LABELS, baseTour);
      const count = (ics.match(/BEGIN:VEVENT/g) ?? []).length;
      expect(count).toBe(1);
    });

    it("registration event shares the same DESCRIPTION as the tour event", () => {
      const desc = "Route / Details:\nCoole Tour";
      const ics = generateIcs(LABELS, baseTour, desc, regDate);
      // 2× content DESCRIPTION (tour + registration) + 1× VALARM DESCRIPTION = 3
      const descOccurrences = (ics.match(/DESCRIPTION:/g) ?? []).length;
      expect(descOccurrences).toBe(3);
    });
  });
});

describe("buildGoogleCalendarUrl", () => {
  const tour = {
    date: "Fr 12. Jun.",
    start_date: "2026-06-12",
    duration_days: 3,
    tour_type: "Ht",
    difficulty: "L",
    group: ["Alpinist/innen"],
    title: "Matterhorn",
    leader: "Max Muster",
    status: "open" as const,
    detail_url: "https://sac-uto.ch/de/touren/123",
    isPast: false,
  };

  it("includes action=TEMPLATE, title, and date range", () => {
    const url = buildGoogleCalendarUrl(LABELS, tour);
    expect(url).toContain("action=TEMPLATE");
    expect(url).toContain("text=Matterhorn");
    expect(url).toContain("dates=20260612%2F20260615");
  });

  it("puts detail_url before description in details param", () => {
    const url = buildGoogleCalendarUrl(LABELS, tour, "Beschreibung");
    const params = new URL(url).searchParams.get("details") ?? "";
    expect(params.indexOf("Details:")).toBeLessThan(params.indexOf("Beschreibung"));
  });

  it("includes detail_url even without description", () => {
    const url = buildGoogleCalendarUrl(LABELS, tour);
    const details = new URL(url).searchParams.get("details") ?? "";
    expect(details).toContain("Details: https://sac-uto.ch/de/touren/123");
  });

  it("omits details param when no detail_url and no description", () => {
    const url = buildGoogleCalendarUrl(LABELS, { ...tour, detail_url: null });
    expect(url).not.toContain("details=");
  });
});

describe("buildGoogleCalendarRegistrationUrl", () => {
  const tour = {
    date: "Fr 12. Jun.",
    start_date: "2026-06-12",
    duration_days: 3,
    tour_type: "Ht",
    difficulty: "L",
    group: ["Alpinist/innen"],
    title: "Matterhorn",
    leader: "Max Muster",
    status: "open" as const,
    detail_url: "https://sac-uto.ch/de/touren/123",
    isPast: false,
  };

  it("prefixes title with Anmeldung:", () => {
    const url = buildGoogleCalendarRegistrationUrl(LABELS, tour, "2026-03-30");
    expect(url).toContain("text=Anmeldung%3A+Matterhorn");
  });

  it("uses registration date as a 1-day event", () => {
    const url = buildGoogleCalendarRegistrationUrl(LABELS, tour, "2026-03-30");
    expect(url).toContain("dates=20260330%2F20260331");
  });

  it("includes detail_url in details param", () => {
    const url = buildGoogleCalendarRegistrationUrl(LABELS, tour, "2026-03-30");
    const details = new URL(url).searchParams.get("details") ?? "";
    expect(details).toContain("Details: https://sac-uto.ch/de/touren/123");
  });
});

describe("icsFileName", () => {
  it("makes a lowercase file name from the title", () => {
    expect(icsFileName("Piz Palü, Biancograt")).toBe("piz-pal---biancograt.ics");
  });
});
