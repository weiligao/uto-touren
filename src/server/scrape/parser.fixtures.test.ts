/**
 * Parser tests against saved (anonymised) copies of real sac-uto.ch pages, so a
 * change to SAC's markup shows up here instead of as missing tours in production.
 * Refresh the fixtures with `node scripts/update-sac-fixtures.mjs`.
 */
import { DIFFICULTY_ORDER, GROUPS, SPECIAL_GROUP_ALLE, TOUR_TYPES } from "@/lib/constants";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getTotalCount, parseTourRows } from "./parser";

const html = readFileSync(new URL("./__fixtures__/tour-list-2025.html", import.meta.url), "utf8");
const tours = parseTourRows(html, 2025);

const KNOWN_TYPES = new Set<string>(TOUR_TYPES.map((t) => t.value));
const KNOWN_GROUPS = new Set<string>([...GROUPS.map((g) => g.value), SPECIAL_GROUP_ALLE]);
const KNOWN_DIFFICULTIES = new Set<string>(DIFFICULTY_ORDER);

describe("parser on a saved SAC result page (2025, first page)", () => {
  it("reads SAC's total from the pagination", () => {
    expect(getTotalCount(html)).toBe(1359);
  });

  it("finds every row of the page", () => {
    expect(tours).toHaveLength(50);
  });

  it("parses the first row field by field", () => {
    expect(tours[0]).toEqual({
      date: "Mi 1. Jan.",
      start_date: "2025-01-01",
      isPast: true,
      duration_days: 1,
      tour_type: "Sk",
      difficulty: "WS+",
      group: ["Alpinist/innen"],
      title: "Badus 2928 m/ausgebucht",
      leader: "Leiter 1",
      status: "full_or_cancelled",
      detail_url:
        "https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail&selected_jahr=2025&touren_nummer=113647",
    });
  });

  it("gives every row a date in the year, in order", () => {
    const dates = tours.map((t) => t.start_date);
    expect(dates.every((d) => /^2025-\d{2}-\d{2}$/.test(d))).toBe(true);
    expect([...dates].sort()).toEqual(dates);
  });

  it("only produces known tour types, groups and difficulties", () => {
    expect(tours.filter((t) => !KNOWN_TYPES.has(t.tour_type)).map((t) => t.tour_type)).toEqual([]);
    expect(tours.flatMap((t) => t.group).filter((g) => !KNOWN_GROUPS.has(g))).toEqual([]);
    expect(tours.filter((t) => t.difficulty && !KNOWN_DIFFICULTIES.has(t.difficulty)).map((t) => t.difficulty)).toEqual(
      [],
    );
  });

  it("recognises the registration status of every row", () => {
    expect(tours.filter((t) => t.status === "unknown")).toEqual([]);
  });

  it("gives every row a title, a positive duration and a detail link on sac-uto.ch", () => {
    for (const tour of tours) {
      expect(tour.title.length).toBeGreaterThan(0);
      expect(tour.duration_days).toBeGreaterThan(0);
      expect(tour.detail_url).toMatch(/^https:\/\/sac-uto\.ch\/.*touren_nummer=\d+/);
    }
  });
});
