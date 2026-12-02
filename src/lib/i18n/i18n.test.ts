import { STATUS_LABELS, TOUR_TYPES } from "@/lib/constants";
import { TOUR_TYPE_PAGES } from "@/lib/tour-type-pages";
import { describe, expect, it, vi } from "vitest";
import { formatGroups, formatLongDate, getMessages, orUnknown } from "./index";

const m = getMessages("de");

describe("German messages", () => {
  it("formats durations in days", () => {
    expect(m.data.duration(1)).toBe("1 Tag");
    expect(m.data.duration(3)).toBe("3 Tage");
    expect(m.data.duration(0)).toBe("0 Tage");
  });

  it("shows empty values as Unbekannt", () => {
    expect(orUnknown(m, "hello")).toBe("hello");
    expect(orUnknown(m, "")).toBe("Unbekannt");
    expect(formatGroups(m, [])).toBe("Unbekannt");
    expect(formatGroups(m, ["Jugend", "Senior/innen"])).toBe("Jugend, Senior/innen");
  });

  it("reads SAC's vocabulary from the shared German lists, falling back to the code", () => {
    for (const { value, label } of TOUR_TYPES) {
      expect(m.data.tourType(value)).toBe(label);
    }
    expect(m.data.tourType("Zz")).toBe("Zz");
    expect(m.data.status).toEqual(STATUS_LABELS);
    for (const page of TOUR_TYPE_PAGES) {
      expect(m.data.tourTypePage(page.slug)).toEqual({ name: page.name, intro: page.intro });
    }
  });

  it("builds the long-date formatter once per language, not once per date", () => {
    const spy = vi.spyOn(Intl, "DateTimeFormat");
    for (let day = 1; day <= 20; day++) {
      formatLongDate(m, new Date(2027, 0, day));
    }
    expect(spy.mock.calls.length).toBeLessThanOrEqual(1);
    spy.mockRestore();
  });

  it("formats a long date in Swiss German, or says the date is unknown", () => {
    expect(formatLongDate(m, new Date(2026, 11, 9))).toBe("Mittwoch, 9. Dezember 2026");
    expect(formatLongDate(m, null)).toBe("Datum unbekannt");
  });

  it("has weekdays Monday first, keyed by JS day of the week", () => {
    expect(m.data.weekdays.map((d) => d.key)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(m.data.weekdays[0]).toEqual({ key: 1, short: "Mo", long: "Montag" });
  });

  it("writes Swiss Standard German (no ß) in every string", () => {
    const strings: string[] = [];
    const collect = (value: unknown) => {
      if (typeof value === "string") {
        strings.push(value);
      } else if (value && typeof value === "object") {
        Object.values(value).forEach(collect);
      }
    };
    collect(m);
    expect(strings.length).toBeGreaterThan(50);
    expect(strings.filter((s) => s.includes("ß"))).toEqual([]);
  });

  it("words counts, names and labels exactly as the UI used to", () => {
    expect(m.data.group("Senior/innen")).toBe("Senior/innen");
    expect(m.data.eventType("Kurs")).toBe("Kurs");
    expect(m.data.tourTypePage("unbekannt")).toEqual({ name: "unbekannt", intro: "" });
    expect(m.home.loadFailedYears("2025, 2026")).toBe(
      "Touren für 2025, 2026 konnten nicht geladen werden. Die übrigen Touren werden angezeigt.",
    );
    expect(m.results.activeCount(3)).toBe("(3 aktiv)");
    expect(m.results.shownLong(12, 24)).toBe("12 von 24 Touren angezeigt");
    expect(m.results.shownShort(12, 24)).toBe("12 / 24 Touren");
    expect(m.results.advancedActive(2)).toBe("2 erweiterte Filter aktiv");
    expect(m.filters.remove("Max")).toBe("Max entfernen");
    expect(m.table.expand("Piz Palü")).toBe("Piz Palü aufklappen");
    expect(m.table.collapse("Piz Palü")).toBe("Piz Palü zuklappen");
    expect(m.table.showMore(20, 45)).toBe("Mehr anzeigen (20 von 45)");
    expect(m.calendar.openTour("Piz Palü", "Offen")).toBe("Tour öffnen: Piz Palü (Offen)");
    expect(m.exportMenu.buttonLabel("Kal.", "Piz Palü")).toBe("Kal.: Export für Piz Palü");
    expect(m.exportMenu.buttonLoadingLabel("Kalender")).toBe("Kalender: wird geladen…");
    expect(m.tourTypePage.heading("Skitouren")).toBe("Skitouren der SAC-Sektion Uto");
    expect(m.tourTypePage.count(1)).toBe("1 ausgeschriebene Tour");
    expect(m.tourTypePage.count(5)).toBe("5 ausgeschriebene Touren");
    expect(m.tourTypePage.emptyBefore("Hochtouren")).toBe(
      "Zurzeit sind keine Hochtouren ausgeschrieben. Vergangene Touren finden Sie im ",
    );
  });
});
