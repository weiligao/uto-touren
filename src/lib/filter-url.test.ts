import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/constants", async (importOriginal) => ({
  ...(await importOriginal<typeof Constants>()),
  YEARS: ["2024", "2025", "2026"],
}));

import type * as Constants from "@/lib/constants";
import { type FilterValues, parseFilters, serializeFilters } from "./filter-url";

const DEFAULTS: FilterValues = {
  years: new Set(),
  tourTypes: new Set(),
  statuses: new Set(),
  weekdays: new Set(),
  durations: new Set(),
  difficulties: new Set(),
  eventTypes: new Set(),
  groups: new Set(),
  leaders: new Set(),
  titles: new Set(),
  showPastTours: false,
  favoritesOnly: false,
  view: "table",
};

const parse = (query: string) => parseFilters(new URLSearchParams(query));

describe("filter URL format", () => {
  it("writes nothing for the defaults", () => {
    expect(serializeFilters(DEFAULTS).toString()).toBe("");
    expect(parse("")).toEqual(DEFAULTS);
  });

  it("round-trips every filter", () => {
    const values: FilterValues = {
      years: new Set(["2025"]),
      tourTypes: new Set(["Ht", "Sk"]),
      statuses: new Set(["open"]),
      weekdays: new Set([6, 0]),
      durations: new Set([2]),
      difficulties: new Set(["WS+"]),
      eventTypes: new Set(["Kurs"]),
      groups: new Set(["Jung-Alpinist/innen"]),
      leaders: new Set(["Muster Max"]),
      titles: new Set(["Aiguille du Chardonnet 3824 m, Arête Forbes"]),
      showPastTours: true,
      favoritesOnly: true,
      view: "calendar",
    };
    expect(parse(serializeFilters(values).toString())).toEqual(values);
  });

  it("keeps the established parameter names and order, so shared links keep working", () => {
    const query = serializeFilters({
      ...DEFAULTS,
      years: new Set(["2025"]),
      tourTypes: new Set(["Ht"]),
      view: "calendar",
      weekdays: new Set([6]),
      showPastTours: true,
      favoritesOnly: true,
    }).toString();
    expect(query).toBe("years=2025&types=Ht&view=calendar&weekdays=6&showPast=true&favorites=1");
  });

  it("reads links written by earlier versions", () => {
    expect(parse("types=Ht,Sk&weekdays=6,0&titles=Piz%20Pal%C3%BC").tourTypes).toEqual(new Set(["Ht", "Sk"]));
    expect(parse("titles=Piz%20Pal%C3%BC").titles).toEqual(new Set(["Piz Palü"]));
  });

  it("shows only favorites for favorites=1 and nothing else", () => {
    expect(parse("favorites=1").favoritesOnly).toBe(true);
    expect(parse("favorites=true").favoritesOnly).toBe(false);
  });

  it("ignores unknown years, unknown statuses and non-numeric numbers", () => {
    expect(parse("years=2025,1999").years).toEqual(new Set());
    expect(parse("statuses=open,bogus").statuses).toEqual(new Set(["open"]));
    expect(parse("weekdays=6,x,0&durations=2,1.5").weekdays).toEqual(new Set([6, 0]));
    expect(parse("durations=2,1.5").durations).toEqual(new Set([2]));
  });
});
