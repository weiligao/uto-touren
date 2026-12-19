import { describe, expect, it } from "vitest";
import { favoriteId, parseFavorites, serializeFavorites } from "./favorites";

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

describe("parseFavorites", () => {
  it("reads what serializeFavorites writes", () => {
    expect(parseFavorites(serializeFavorites(new Set(["1", "22"])))).toEqual(new Set(["1", "22"]));
  });

  it("treats missing, broken or foreign values as no favorites", () => {
    expect(parseFavorites(null)).toEqual(new Set());
    expect(parseFavorites("{not json")).toEqual(new Set());
    expect(parseFavorites('{"a":1}')).toEqual(new Set());
  });

  it("drops entries that aren't tour numbers", () => {
    expect(parseFavorites('["12", 13, "abc", null, "14"]')).toEqual(new Set(["12", "14"]));
  });
});
