import { describe, expect, it, vi } from "vitest";

// Pin the backfill range so the expectations don't depend on when tests run.
vi.mock("@/lib/constants", async (importOriginal) => ({
  ...(await importOriginal<typeof Constants>()),
  YEARS: ["2013", "2014", "2015", "2024", "2025", "2026", "2027"],
}));

import type * as Constants from "@/lib/constants";
import { yearsToLoad } from "./tour-years";

const JUNE_2026 = new Date("2026-06-15T10:00:00Z");

describe("yearsToLoad", () => {
  it("loads only the current and next year for the default upcoming view", () => {
    expect(yearsToLoad({ showPastTours: false, selectedYears: new Set() }, JUNE_2026)).toEqual(["2026", "2027"]);
  });

  it("adds years selected in a shared link", () => {
    expect(yearsToLoad({ showPastTours: false, selectedYears: new Set(["2014"]) }, JUNE_2026)).toEqual([
      "2014",
      "2026",
      "2027",
    ]);
  });

  it("loads every year when past tours are shown", () => {
    expect(yearsToLoad({ showPastTours: true, selectedYears: new Set() }, JUNE_2026)).toHaveLength(7);
  });

  it("ignores years outside the known range", () => {
    expect(yearsToLoad({ showPastTours: false, selectedYears: new Set(["1999"]) }, JUNE_2026)).toEqual([
      "2026",
      "2027",
    ]);
  });

  it("uses the Zurich calendar year at New Year", () => {
    // 23:30 UTC on 31 Dec 2025 is already 2026 in Zurich.
    expect(yearsToLoad({ showPastTours: false, selectedYears: new Set() }, new Date("2025-12-31T23:30:00Z"))).toEqual([
      "2026",
      "2027",
    ]);
  });
});
