import { TOUR_TYPES } from "@/lib/constants";
import { findTourTypePage, TOUR_TYPE_PAGES } from "@/lib/tour-type-pages";
import { describe, expect, it } from "vitest";

describe("TOUR_TYPE_PAGES", () => {
  it("has unique, URL-safe slugs", () => {
    const slugs = TOUR_TYPE_PAGES.map((page) => page.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(slug).toMatch(/^[a-z]+(-[a-z]+)*$/);
    }
  });

  it("only uses known tour type codes, each on one page at most", () => {
    const known = new Set<string>(TOUR_TYPES.map((t) => t.value));
    const codes = TOUR_TYPE_PAGES.flatMap((page) => page.types);
    expect(codes.filter((code) => !known.has(code))).toEqual([]);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it("is sorted alphabetically by name, as the footer lists it", () => {
    const names = TOUR_TYPE_PAGES.map((page) => page.name);
    expect(names).toEqual([...names].sort(new Intl.Collator("de-CH").compare));
  });

  it("writes UI text in Swiss Standard German (no ß)", () => {
    for (const page of TOUR_TYPE_PAGES) {
      expect(`${page.name} ${page.intro}`).not.toContain("ß");
    }
  });
});

describe("findTourTypePage", () => {
  it("finds a page by slug and returns undefined for unknown slugs", () => {
    expect(findTourTypePage("skitouren")?.types).toEqual(["Sk"]);
    expect(findTourTypePage("unbekannt")).toBeUndefined();
  });
});
