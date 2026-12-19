import { describe, expect, it } from "vitest";
import { favoriteId, isTourNumber } from "./favorites";

const DETAIL =
  "https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail&selected_jahr=2025&touren_nummer=113647";

describe("favoriteId", () => {
  it("is the tour number from the detail URL", () => {
    expect(favoriteId({ detail_url: DETAIL })).toBe("113647");
  });

  it("is null without a detail URL or tour number", () => {
    expect(favoriteId({ detail_url: null })).toBeNull();
    expect(favoriteId({ detail_url: "https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail" })).toBeNull();
    expect(favoriteId({ detail_url: `${DETAIL}x` })).toBeNull();
    expect(favoriteId({ detail_url: "not a url" })).toBeNull();
  });
});

describe("isTourNumber", () => {
  it("accepts digits only", () => {
    expect(isTourNumber("113647")).toBe(true);
    for (const value of ["", "12a", "-1", " 1", "1234567890123", 12, null]) {
      expect(isTourNumber(value)).toBe(false);
    }
  });
});
