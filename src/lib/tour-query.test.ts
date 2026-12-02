import type { Tour } from "@/lib/types";
import { describe, expect, it } from "vitest";
import {
  InvalidQueryError,
  normalizeText,
  queryTours,
  todayInZurich,
  withCurrentIsPast,
  type TourQuery,
} from "./tour-query";

function tour(overrides: Partial<Tour>): Tour {
  return {
    date: "Sa 6. Juni",
    start_date: "2026-06-06",
    duration_days: 1,
    tour_type: "Ht",
    difficulty: "WS",
    group: ["Alpinist/innen"],
    title: "Tour",
    leader: "Muster Max",
    status: "open",
    detail_url: "https://sac-uto.ch/de/x",
    isPast: false,
    ...overrides,
  };
}

const base: TourQuery = { limit: 100, offset: 0 };
const titles = (tours: Tour[], query: Partial<TourQuery>) =>
  queryTours(tours, { ...base, ...query }).tours.map((t) => t.title);

describe("normalizeText", () => {
  it("strips accents and lowercases", () => {
    expect(normalizeText("Piz Palü")).toBe("piz palu");
    expect(normalizeText("  MÜLLER ")).toBe("muller");
  });
});

describe("todayInZurich", () => {
  it("uses the Zurich calendar day, not UTC", () => {
    // 23:30 UTC on Dec 31 is already Jan 1 in Zurich (UTC+1).
    expect(todayInZurich(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });
});

describe("queryTours", () => {
  it("filters by inclusive start date range", () => {
    const tours = [
      tour({ title: "a", start_date: "2026-01-01" }),
      tour({ title: "b", start_date: "2026-02-01" }),
      tour({ title: "c", start_date: "2026-03-01" }),
    ];
    expect(titles(tours, { dateFrom: "2026-02-01", dateTo: "2026-03-01" })).toEqual(["b", "c"]);
  });

  it("matches title and leader as accent- and case-insensitive substrings", () => {
    const tours = [
      tour({ title: "Piz Palü 3900 m", leader: "Müller Anna, Meier Beat" }),
      tour({ title: "Tödi", leader: "Huber Carla" }),
    ];
    expect(titles(tours, { title: "PALU" })).toEqual(["Piz Palü 3900 m"]);
    expect(titles(tours, { leader: "muller" })).toEqual(["Piz Palü 3900 m"]);
    expect(titles(tours, { leader: "meier" })).toEqual(["Piz Palü 3900 m"]);
  });

  it("treats tours for 'Alle' as matching every group", () => {
    const tours = [
      tour({ title: "jugend", group: ["Jugend"] }),
      tour({ title: "alle", group: ["Alle"] }),
      tour({ title: "senioren", group: ["Senior/innen"] }),
    ];
    expect(titles(tours, { groups: ["Jugend"] })).toEqual(["alle", "jugend"]);
  });

  it("separates courses from tours by difficulty", () => {
    const tours = [tour({ title: "kurs", difficulty: "KSII" }), tour({ title: "tour", difficulty: "WS" })];
    expect(titles(tours, { eventType: "Kurs" })).toEqual(["kurs"]);
    expect(titles(tours, { eventType: "Tour" })).toEqual(["tour"]);
  });

  describe("difficulty range", () => {
    const tours = [
      tour({ title: "L", difficulty: "L" }),
      tour({ title: "WS", difficulty: "WS" }),
      tour({ title: "ZS", difficulty: "ZS" }),
      tour({ title: "S", difficulty: "S" }),
      tour({ title: "T3", difficulty: "T3" }),
    ];

    it("includes both bounds within one scale", () => {
      expect(titles(tours, { difficultyMin: "WS", difficultyMax: "ZS" })).toEqual(["WS", "ZS"]);
    });

    it("supports open-ended ranges on the bound's scale only", () => {
      expect(titles(tours, { difficultyMax: "WS" })).toEqual(["L", "WS"]);
      expect(titles(tours, { difficultyMin: "T2" })).toEqual(["T3"]);
    });

    it("rejects bounds on different scales", () => {
      expect(() => queryTours(tours, { ...base, difficultyMin: "WS", difficultyMax: "T4" })).toThrow(InvalidQueryError);
    });

    it("rejects unknown difficulty values", () => {
      expect(() => queryTours(tours, { ...base, difficultyMin: "XYZ" })).toThrow(InvalidQueryError);
    });
  });

  it("requires every day of the tour to fall on a selected weekday", () => {
    const tours = [
      // 2026-06-06 is a Saturday.
      tour({ title: "sat-sun", start_date: "2026-06-06", duration_days: 2 }),
      tour({ title: "sat-mon", start_date: "2026-06-06", duration_days: 3 }),
    ];
    expect(titles(tours, { weekdays: [6, 0] })).toEqual(["sat-sun"]);
  });

  it("filters by duration and status", () => {
    const tours = [
      tour({ title: "1d", duration_days: 1 }),
      tour({ title: "3d", duration_days: 3, status: "full_or_cancelled" }),
      tour({ title: "5d", duration_days: 5 }),
    ];
    expect(titles(tours, { durationMin: 2, durationMax: 4 })).toEqual(["3d"]);
    expect(titles(tours, { statuses: ["open"] })).toEqual(["1d", "5d"]);
  });

  it("sorts by start date then title, ascending or descending", () => {
    const tours = [
      tour({ title: "b", start_date: "2026-01-02" }),
      tour({ title: "c", start_date: "2026-01-01" }),
      tour({ title: "a", start_date: "2026-01-02" }),
    ];
    expect(titles(tours, {})).toEqual(["c", "a", "b"]);
    expect(titles(tours, { sort: "desc" })).toEqual(["b", "a", "c"]);
  });

  it("pages results and reports next_offset", () => {
    const tours = Array.from({ length: 5 }, (_, i) => tour({ title: `t${i}`, start_date: `2026-01-0${i + 1}` }));
    const first = queryTours(tours, { limit: 2, offset: 0 });
    expect(first).toMatchObject({ total: 5, next_offset: 2 });
    expect(first.tours.map((t) => t.title)).toEqual(["t0", "t1"]);
    const last = queryTours(tours, { limit: 2, offset: 4 });
    expect(last.tours.map((t) => t.title)).toEqual(["t4"]);
    expect(last.next_offset).toBeNull();
    expect(queryTours(tours, { limit: 2, offset: 10 })).toMatchObject({ total: 5, tours: [], next_offset: null });
  });

  it("returns a client-friendly tour shape", () => {
    const [result] = queryTours(
      [tour({ start_date: "2026-06-30", duration_days: 3, leader: "A B, C D", difficulty: "KSI" })],
      base,
    ).tours;
    expect(result).toMatchObject({
      start_date: "2026-06-30",
      end_date: "2026-07-02",
      tour_type_label: "Hochtour",
      event_type: "Kurs",
      leaders: ["A B", "C D"],
    });
    expect(result).not.toHaveProperty("isPast");
  });
});

describe("withCurrentIsPast", () => {
  it("marks tours starting today or earlier as past, regardless of the stored flag", () => {
    const tours = [
      tour({ title: "yesterday", start_date: "2026-06-14", isPast: false }),
      tour({ title: "today", start_date: "2026-06-15", isPast: false }),
      tour({ title: "tomorrow", start_date: "2026-06-16", isPast: true }),
    ];
    expect(withCurrentIsPast(tours, "2026-06-15").map((t) => [t.title, t.isPast])).toEqual([
      ["yesterday", true],
      ["today", true],
      ["tomorrow", false],
    ]);
  });

  it("returns the same objects when the flag is already right", () => {
    const upToDate = tour({ start_date: "2026-06-16", isPast: false });
    const [result] = withCurrentIsPast([upToDate], "2026-06-15");
    expect(result).toBe(upToDate);
  });
});

describe("tour types", () => {
  it("knows SAC's Integrative Tour type (It)", () => {
    const [result] = queryTours([tour({ tour_type: "It" })], { ...base, tourTypes: ["It"] }).tours;
    expect(result?.tour_type_label).toBe("Integrative Tour");
  });
});
