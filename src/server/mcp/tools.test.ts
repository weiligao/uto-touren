import type * as TourDetailModule from "@/server/tour-detail";
import type { Tour } from "@/lib/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCachedToursOnly: vi.fn(),
  checkRateLimit: vi.fn(),
  cachedFetchDetail: vi.fn(),
}));

vi.mock("@/server/tours", () => ({ getCachedToursOnly: mocks.getCachedToursOnly }));
vi.mock("@/server/rate-limit", () => ({ checkRateLimit: mocks.checkRateLimit }));
vi.mock("@/server/tour-detail", async (importOriginal) => ({
  ...(await importOriginal<typeof TourDetailModule>()),
  cachedFetchDetail: mocks.cachedFetchDetail,
}));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

import { getReferenceData, getTourDetails, searchTours } from "./tools";

function tour(start_date: string, title = "Tour", detail_url: string | null = null): Tour {
  return {
    date: "",
    start_date,
    duration_days: 1,
    tour_type: "Ht",
    difficulty: "WS",
    group: ["Alle"],
    title,
    leader: "Muster Max",
    status: "open",
    detail_url,
    isPast: false,
  };
}

function parse(result: { content: Array<{ text: string }>; isError?: boolean }) {
  // A missing first content block makes JSON.parse throw, failing the test.
  return JSON.parse(result.content[0]?.text ?? "");
}

const DETAIL_URL =
  "https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail&selected_jahr=2026&touren_nummer=1";

const EMPTY = {
  route_details: null,
  additional_info: null,
  equipment: null,
  travel_route: null,
  accommodation: null,
  costs: null,
  registration_start: null,
};

afterEach(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-06-15T10:00:00Z"));
  mocks.getCachedToursOnly.mockReset();
  mocks.checkRateLimit.mockReset().mockResolvedValue({ ok: true });
  mocks.cachedFetchDetail.mockReset();
});

describe("searchTours", () => {
  it("defaults to upcoming tours from today onwards", async () => {
    mocks.getCachedToursOnly.mockImplementation(async (year: string) =>
      year === "2026" ? [tour("2026-06-14", "past"), tour("2026-06-15", "today"), tour("2026-07-01", "later")] : [],
    );
    const data = parse(await searchTours({}));
    expect(data.tours.map((t: { title: string }) => t.title)).toEqual(["today", "later"]);
    expect(data.applied_default_date_from).toBe("2026-06-15");
    expect(data.years_searched[0]).toBe("2026");
    expect(mocks.getCachedToursOnly).not.toHaveBeenCalledWith("2025");
  });

  it("includes past tours when years are given", async () => {
    mocks.getCachedToursOnly.mockResolvedValue([tour("2024-03-01", "old")]);
    const data = parse(await searchTours({ years: ["2024"] }));
    expect(data.tours).toHaveLength(1);
    expect(mocks.getCachedToursOnly).toHaveBeenCalledTimes(1);
  });

  it("loads only the years covered by a date range", async () => {
    mocks.getCachedToursOnly.mockResolvedValue([]);
    await searchTours({ date_from: "2020-12-01", date_to: "2021-02-01" });
    expect(mocks.getCachedToursOnly.mock.calls.map((c) => c[0])).toEqual(["2020", "2021"]);
  });

  it("reports years outside the known range as unavailable without reading the cache", async () => {
    mocks.getCachedToursOnly.mockResolvedValue([]);
    const data = parse(await searchTours({ years: ["1999", "2024"] }));
    expect(data.unavailable_years).toEqual(["1999"]);
    expect(mocks.getCachedToursOnly.mock.calls.map((c) => c[0])).toEqual(["2024"]);
  });

  it("reports uncached years instead of failing", async () => {
    mocks.getCachedToursOnly.mockImplementation(async (year: string) =>
      year === "2023" ? null : [tour(`${year}-05-01`)],
    );
    const data = parse(await searchTours({ years: ["2022", "2023"] }));
    expect(data.unavailable_years).toEqual(["2023"]);
    expect(data.total).toBe(1);
  });

  it("returns a tool error for an inverted date range without reading the cache", async () => {
    const result = await searchTours({ date_from: "2026-05-01", date_to: "2026-04-01" });
    expect(result.isError).toBe(true);
    expect(mocks.getCachedToursOnly).not.toHaveBeenCalled();
  });

  it("returns a tool error for an invalid difficulty range", async () => {
    mocks.getCachedToursOnly.mockResolvedValue([]);
    const result = await searchTours({ years: ["2026"], difficulty_min: "WS", difficulty_max: "T3" });
    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain("different scales");
  });

  it("returns a tool error when rate limited, without reading the cache", async () => {
    mocks.checkRateLimit.mockResolvedValue({ ok: false, retryAfterSeconds: 12 });
    const result = await searchTours({});
    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain("12 seconds");
    expect(mocks.getCachedToursOnly).not.toHaveBeenCalled();
  });
});

describe("getTourDetails", () => {
  it("rejects URLs outside sac-uto.ch without fetching", async () => {
    const result = await getTourDetails({ detail_url: "https://example.com/?page=detail" });
    expect(result.isError).toBe(true);
    expect(mocks.cachedFetchDetail).not.toHaveBeenCalled();
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
  });

  it("applies the stricter details rate limit", async () => {
    mocks.checkRateLimit.mockResolvedValue({ ok: false, retryAfterSeconds: 30 });
    const result = await getTourDetails({ detail_url: DETAIL_URL });
    expect(mocks.checkRateLimit).toHaveBeenCalledWith(undefined, ["mcp", "mcpDetails"]);
    expect(result.isError).toBe(true);
    expect(mocks.cachedFetchDetail).not.toHaveBeenCalled();
  });

  it("rejects URLs that are not in the cached tour data, without fetching", async () => {
    mocks.getCachedToursOnly.mockResolvedValue([tour("2026-07-01", "Tour", DETAIL_URL)]);
    const result = await getTourDetails({ detail_url: `${DETAIL_URL}&cachebust=1` });
    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain("Unknown detail_url");
    expect(mocks.cachedFetchDetail).not.toHaveBeenCalled();
  });

  it("rejects URLs whose year is not cached, without fetching", async () => {
    mocks.getCachedToursOnly.mockResolvedValue(null);
    const result = await getTourDetails({ detail_url: DETAIL_URL });
    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain("temporarily unavailable");
    expect(mocks.cachedFetchDetail).not.toHaveBeenCalled();
  });

  it("looks up only the year named in the URL", async () => {
    mocks.getCachedToursOnly.mockResolvedValue([tour("2026-07-01", "Tour", DETAIL_URL)]);
    mocks.cachedFetchDetail.mockResolvedValue({ ...EMPTY, costs: "CHF 1" });
    await getTourDetails({ detail_url: DETAIL_URL });
    expect(mocks.getCachedToursOnly.mock.calls.map((c) => c[0])).toEqual(["2026"]);
  });

  it("returns parsed details", async () => {
    mocks.getCachedToursOnly.mockResolvedValue([tour("2026-07-01", "Tour", DETAIL_URL)]);
    mocks.cachedFetchDetail.mockResolvedValue({
      route_details: "Route",
      additional_info: null,
      equipment: "Pickel",
      travel_route: null,
      accommodation: null,
      costs: "CHF 100",
      registration_start: "2026-01-01",
    });
    const data = parse(await getTourDetails({ detail_url: DETAIL_URL }));
    expect(data).toMatchObject({ detail_url: DETAIL_URL, equipment: "Pickel", costs: "CHF 100" });
  });

  it("returns a tool error when no details could be fetched", async () => {
    mocks.getCachedToursOnly.mockResolvedValue([tour("2026-07-01", "Tour", DETAIL_URL)]);
    mocks.cachedFetchDetail.mockRejectedValue(new Error("down"));
    const result = await getTourDetails({ detail_url: DETAIL_URL });
    expect(result.isError).toBe(true);
  });
});

describe("getReferenceData", () => {
  it("lists filter values and difficulty scales", async () => {
    const data = parse(await getReferenceData({}));
    expect(data.tour_types).toContainEqual({ value: "Ht", label: "Hochtour" });
    expect(data.statuses.map((s: { value: string }) => s.value)).toEqual([
      "open",
      "full_or_cancelled",
      "not_yet_open",
      "unknown",
    ]);
    expect(data.difficulty_scales.find((s: { id: string }) => s.id === "hiking").values).toEqual([
      "T1",
      "T2",
      "T3",
      "T4",
      "T5",
      "T6",
    ]);
  });
});
