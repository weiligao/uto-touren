import { describe, expect, it } from "vitest";
import { compareDifficulties, formatDuration, isKurs, parseDuration, parseLeaders, unknownIfEmpty } from "./utils";

describe("isKurs", () => {
  it.each(["KSI", "KSII", "KSIII", "KSIV", "KSV"])("%s is a Kurs difficulty", (d) => {
    expect(isKurs(d)).toBe(true);
  });

  it.each(["KI", "KII", "Ht", "WS", "", "KS", "KSVI"])("%s is not a Kurs difficulty", (d) => {
    expect(isKurs(d)).toBe(false);
  });
});

describe("compareDifficulties", () => {
  it("orders known values by scale", () => {
    const input = ["ZS", "L", "WS", "S"];
    expect([...input].sort(compareDifficulties)).toEqual(["L", "WS", "ZS", "S"]);
  });

  it("puts unknown values after all known ones", () => {
    const result = ["Unbekannt", "L", "T3"].sort(compareDifficulties);
    expect(result[0]).toBe("L");
    expect(result[1]).toBe("T3");
    expect(result[2]).toBe("Unbekannt");
  });

  it("sorts multiple unknowns alphabetically among themselves", () => {
    const result = ["ZZZ", "AAA", "T1"].sort(compareDifficulties);
    expect(result).toEqual(["T1", "AAA", "ZZZ"]);
  });

  it("returns 0 for equal values", () => {
    expect(compareDifficulties("T3", "T3")).toBe(0);
  });

  it("handles empty string as unknown (after known values)", () => {
    const result = ["", "L"].sort(compareDifficulties);
    expect(result[0]).toBe("L");
    expect(result[1]).toBe("");
  });
});

describe("parseDuration", () => {
  it("parses '2 Tage'", () => {
    expect(parseDuration("2 Tage")).toBe(2);
  });

  it("parses '1 Tag'", () => {
    expect(parseDuration("1 Tag")).toBe(1);
  });

  it("parses '14 Tage'", () => {
    expect(parseDuration("14 Tage")).toBe(14);
  });

  it("defaults to 1 for empty string", () => {
    expect(parseDuration("")).toBe(1);
  });

  it("defaults to 1 for non-numeric string", () => {
    expect(parseDuration("no number")).toBe(1);
  });
});

describe("formatDuration", () => {
  it("singular", () => {
    expect(formatDuration(1)).toBe("1 Tag");
  });

  it("plural", () => {
    expect(formatDuration(3)).toBe("3 Tage");
  });

  it("zero", () => {
    expect(formatDuration(0)).toBe("0 Tage");
  });
});

describe("unknownIfEmpty", () => {
  it("returns value when non-empty", () => {
    expect(unknownIfEmpty("hello")).toBe("hello");
  });

  it("returns Unbekannt for empty string", () => {
    expect(unknownIfEmpty("")).toBe("Unbekannt");
  });
});

describe("parseLeaders", () => {
  it("parses single leader", () => {
    expect(parseLeaders("Max Muster")).toEqual(["Max Muster"]);
  });

  it("parses multiple comma-separated leaders", () => {
    expect(parseLeaders("Alice, Bob, Charlie")).toEqual(["Alice", "Bob", "Charlie"]);
  });

  it("trims whitespace around names", () => {
    expect(parseLeaders("  Alice  ,  Bob  ")).toEqual(["Alice", "Bob"]);
  });

  it("filters out empty segments", () => {
    expect(parseLeaders("Alice,,Bob")).toEqual(["Alice", "Bob"]);
  });

  it("filters trailing comma", () => {
    expect(parseLeaders("Alice, Bob,")).toEqual(["Alice", "Bob"]);
  });

  it("handles leading comma", () => {
    expect(parseLeaders(",Alice,Bob")).toEqual(["Alice", "Bob"]);
  });

  it("returns empty array for empty string", () => {
    expect(parseLeaders("")).toEqual([]);
  });

  it("returns empty array for comma-only string", () => {
    expect(parseLeaders(",,,")).toEqual([]);
  });

  it("returns empty array for whitespace-only string", () => {
    expect(parseLeaders("   ,   ,   ")).toEqual([]);
  });
});
