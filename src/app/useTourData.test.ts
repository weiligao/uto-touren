// @vitest-environment jsdom
import type { Tour } from "@/lib/types";
import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useTourData } from "./useTourData";

function tour(start_date: string, title = start_date): Tour {
  return {
    date: "",
    start_date,
    duration_days: 1,
    tour_type: "Ht",
    difficulty: "WS",
    group: ["Alle"],
    title,
    leader: "",
    status: "open",
    detail_url: null,
    isPast: false,
  };
}

/** Mock /api/scrape: `years` maps a year to its tours, or to an HTTP status for a failure. */
function serve(years: Record<string, Tour[] | number>) {
  const fetchMock = vi.fn(async (url: string) => {
    const year = new URL(url, "http://localhost").searchParams.get("year") ?? "";
    const entry = years[year];
    if (typeof entry === "number" || entry === undefined) {
      return new Response("{}", { status: typeof entry === "number" ? entry : 404 });
    }
    return Response.json({ year, tours: entry });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

const requestedYears = (fetchMock: ReturnType<typeof serve>) =>
  fetchMock.mock.calls.map(([url]) => new URL(url, "http://localhost").searchParams.get("year"));

beforeEach(() => {
  vi.unstubAllGlobals();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useTourData", () => {
  it("requests only the years asked for", async () => {
    const fetchMock = serve({ "2026": [tour("2026-07-01")], "2027": [tour("2027-01-10")] });
    const years = ["2026", "2027"];
    const { result } = renderHook(() => useTourData(years, []));
    await waitFor(() => expect(result.current.tours).toHaveLength(2));
    expect(requestedYears(fetchMock).sort()).toEqual(["2026", "2027"]);
    expect(result.current.loading).toBe(false);
  });

  it("shows server-rendered tours until their year has loaded, then replaces them", async () => {
    serve({ "2026": [tour("2026-07-01", "loaded")] });
    const years = ["2026"];
    const { result } = renderHook(() => useTourData(years, [tour("2026-07-01", "initial")]));
    expect(result.current.tours.map((t) => t.title)).toEqual(["initial"]);
    expect(result.current.loading).toBe(false);
    expect(result.current.loadingMore).toBe(true);
    await waitFor(() => expect(result.current.tours.map((t) => t.title)).toEqual(["loaded"]));
    expect(result.current.loadingMore).toBe(false);
  });

  it("keeps the years that loaded when another year fails", async () => {
    serve({ "2026": [tour("2026-07-01")], "2027": 503 });
    const years = ["2026", "2027"];
    const { result } = renderHook(() => useTourData(years, []));
    await waitFor(() => expect(result.current.failedYears).toEqual(["2027"]));
    expect(result.current.tours).toHaveLength(1);
    expect(result.current.loading).toBe(false);
  });

  it("loads additional years when asked, keeping those already loaded", async () => {
    const fetchMock = serve({ "2025": [tour("2025-03-01")], "2026": [tour("2026-07-01")] });
    const { result, rerender } = renderHook(({ years }) => useTourData(years, []), {
      initialProps: { years: ["2026"] },
    });
    await waitFor(() => expect(result.current.tours).toHaveLength(1));
    rerender({ years: ["2025", "2026"] });
    await waitFor(() => expect(result.current.tours).toHaveLength(2));
    // 2026 was not requested a second time.
    expect(requestedYears(fetchMock).sort()).toEqual(["2025", "2026"]);
  });

  it("retries failed years", async () => {
    const fetchMock = serve({ "2026": 503 });
    const years = ["2026"];
    const { result } = renderHook(() => useTourData(years, []));
    await waitFor(() => expect(result.current.failedYears).toEqual(["2026"]));
    serve({ "2026": [tour("2026-07-01")] });
    act(() => {
      result.current.retry();
    });
    await waitFor(() => expect(result.current.tours).toHaveLength(1));
    expect(result.current.failedYears).toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("recalculates a stale isPast flag for today", async () => {
    // Scraped as upcoming, but its start date has passed since.
    serve({ "2020": [{ ...tour("2020-07-01"), isPast: false }] });
    const years = ["2020"];
    const { result } = renderHook(() => useTourData(years, []));
    await waitFor(() => expect(result.current.tours).toHaveLength(1));
    expect(result.current.tours[0]?.isPast).toBe(true);
  });

  it("reports loading while nothing can be shown yet", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    const years = ["2026"];
    const { result } = renderHook(() => useTourData(years, []));
    expect(result.current.loading).toBe(true);
    expect(result.current.tours).toEqual([]);
  });
});
