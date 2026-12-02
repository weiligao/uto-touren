import { describe, expect, it } from "vitest";
import { getTourWeekdays, parseDateString, parseGermanDate, todayInZurich } from "./dates";

describe("parseDateString", () => {
  it("parses a YYYY-MM-DD string as local date", () => {
    const result = parseDateString("2026-06-12");
    expect(result).toEqual(new Date(2026, 5, 12));
  });

  it("parses month boundary correctly (January)", () => {
    expect(parseDateString("2026-01-01")).toEqual(new Date(2026, 0, 1));
  });

  it("parses month boundary correctly (December)", () => {
    expect(parseDateString("2026-12-31")).toEqual(new Date(2026, 11, 31));
  });
});

describe("parseGermanDate", () => {
  it("parses standard date with weekday prefix", () => {
    const result = parseGermanDate("Fr 12. Jun.", 2026);
    expect(result).toEqual(new Date(2026, 5, 12));
  });

  it("parses date with umlaut month (März)", () => {
    const result = parseGermanDate("Sa 6. März", 2026);
    expect(result).toEqual(new Date(2026, 2, 6));
  });

  it("parses Juli", () => {
    const result = parseGermanDate("Mo 14. Juli", 2026);
    expect(result).toEqual(new Date(2026, 6, 14));
  });

  it("parses Sept", () => {
    const result = parseGermanDate("Di 1. Sept", 2026);
    expect(result).toEqual(new Date(2026, 8, 1));
  });

  it.each([
    ["Fr 3. Jul.", 6],
    ["Fr 3. Juli", 6],
    ["Mi 3. Juni", 5],
    ["Do 3. Sep.", 8],
    ["Do 3. September", 8],
    ["Sa 3. Dezember", 11],
    ["Di 3. Mär", 2],
    ["Mo 3. jan.", 0],
  ])("accepts month name or abbreviation %s", (text, month) => {
    expect(parseGermanDate(text, 2026)).toEqual(new Date(2026, month, 3));
  });

  it.each(["Fr 3. Ju", "Fr 3. Julix", "Fr 3. Septembre", "Fr 3. Jx"])("rejects %s", (text) => {
    expect(parseGermanDate(text, 2026)).toBeNull();
  });

  it("rejects a day that doesn't exist instead of rolling into the next month", () => {
    expect(parseGermanDate("Mi 31. Juni", 2026)).toBeNull();
    expect(parseGermanDate("Fr 29. Feb.", 2026)).toBeNull();
    expect(parseGermanDate("Fr 29. Feb.", 2028)).toEqual(new Date(2028, 1, 29));
  });

  it("returns null for unrecognized format", () => {
    expect(parseGermanDate("invalid", 2026)).toBeNull();
  });

  it("returns null for unrecognized month", () => {
    expect(parseGermanDate("Fr 12. Xyz", 2026)).toBeNull();
  });

  it("returns null for empty string", () => {
    expect(parseGermanDate("", 2026)).toBeNull();
  });
});

describe("getTourWeekdays", () => {
  // 2026-04-01 is a Wednesday (day 3)

  it("1-day tour returns single weekday", () => {
    // 2026-04-01 = Wednesday = 3
    expect(getTourWeekdays("2026-04-01", 1)).toEqual([3]);
  });

  it("2-day tour returns two consecutive weekdays", () => {
    // Wed=3, Thu=4
    expect(getTourWeekdays("2026-04-01", 2)).toEqual([3, 4]);
  });

  it("3-day tour returns three consecutive weekdays", () => {
    // Wed=3, Thu=4, Fri=5
    expect(getTourWeekdays("2026-04-01", 3)).toEqual([3, 4, 5]);
  });

  it("wraps correctly across Sunday into next week", () => {
    // 2026-04-04 = Saturday=6, Sun=0, Mon=1
    expect(getTourWeekdays("2026-04-04", 3)).toEqual([6, 0, 1]);
  });

  it("duration 0 returns empty array", () => {
    expect(getTourWeekdays("2026-04-01", 0)).toEqual([]);
  });
});

describe("todayInZurich", () => {
  it("uses the Zurich calendar day, not UTC", () => {
    // 23:30 UTC on Dec 31 is already Jan 1 in Zurich (UTC+1).
    expect(todayInZurich(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });
});
