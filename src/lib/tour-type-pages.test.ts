import { TOUR_TYPES } from "@/lib/constants";
import { findTourTypePage, TOUR_TYPE_PAGES, tourTypePath } from "@/lib/tour-type-pages";
import { describe, expect, it } from "vitest";

describe("TOUR_TYPE_PAGES", () => {
  it.each(["slug", "germanSlug"] as const)("has unique, URL-safe values of %s", (key) => {
    const slugs = TOUR_TYPE_PAGES.map((page) => page[key]);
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
  it("finds a page by the slug in its URL, in that URL's language", () => {
    expect(findTourTypePage("de", "skitouren")?.types).toEqual(["Sk"]);
    expect(findTourTypePage("en", "ski-tours")?.types).toEqual(["Sk"]);
  });

  it("doesn't take one language's slug for the other's", () => {
    expect(findTourTypePage("de", "ski-tours")).toBeUndefined();
    expect(findTourTypePage("en", "skitouren")).toBeUndefined();
    expect(findTourTypePage("de", "unbekannt")).toBeUndefined();
  });
});

describe("tourTypePath", () => {
  it("uses a German path for German and an English one for English", () => {
    const page = TOUR_TYPE_PAGES.find((p) => p.types.includes("Ek"));
    expect(page && tourTypePath("de", page)).toBe("/touren/eisklettern");
    expect(page && tourTypePath("en", page)).toBe("/en/tours/ice-climbing-tours");
  });
});
