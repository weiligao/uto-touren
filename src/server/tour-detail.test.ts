import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCachedToursOnly: vi.fn(),
  cacheOptions: [] as Array<{ revalidate?: number }>,
}));

vi.mock("@/server/tours", () => ({ getCachedToursOnly: mocks.getCachedToursOnly }));
vi.mock("next/cache", () => ({
  unstable_cache: (fn: unknown, _key: unknown, options: { revalidate?: number }) => {
    mocks.cacheOptions.push(options);
    return fn;
  },
}));

import { TOUR_DETAIL_CACHE_SECONDS, cachedFetchDetail, checkDetailUrl, validateDetailUrl } from "./tour-detail";

const DETAIL_URL =
  "https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail&selected_jahr=2024&touren_nummer=7";

beforeEach(() => {
  mocks.getCachedToursOnly.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("validateDetailUrl", () => {
  it("accepts https URLs on sac-uto.ch and subdomains only", () => {
    expect(validateDetailUrl(DETAIL_URL)).not.toBeNull();
    expect(validateDetailUrl("https://www.sac-uto.ch/x")).not.toBeNull();
    expect(validateDetailUrl("http://sac-uto.ch/x")).toBeNull();
    expect(validateDetailUrl("https://sac-uto.ch.evil.com/x")).toBeNull();
    expect(validateDetailUrl("https://evilsac-uto.ch/x")).toBeNull();
    expect(validateDetailUrl("not a url")).toBeNull();
  });
});

describe("checkDetailUrl", () => {
  it("matches a URL from the cached tours, loading only the year in the URL", async () => {
    mocks.getCachedToursOnly.mockResolvedValue([{ detail_url: DETAIL_URL }]);
    await expect(checkDetailUrl(new URL(DETAIL_URL))).resolves.toBe("known");
    expect(mocks.getCachedToursOnly.mock.calls.map((c) => c[0])).toEqual(["2024"]);
  });

  it("rejects the same URL with extra query parameters", async () => {
    mocks.getCachedToursOnly.mockResolvedValue([{ detail_url: DETAIL_URL }]);
    await expect(checkDetailUrl(new URL(`${DETAIL_URL}&x=1`))).resolves.toBe("unknown");
  });

  it("searches all years when the URL names no known year", async () => {
    mocks.getCachedToursOnly.mockResolvedValue([]);
    await expect(checkDetailUrl(new URL("https://sac-uto.ch/?page=detail&touren_nummer=7"))).resolves.toBe("unknown");
    expect(mocks.getCachedToursOnly.mock.calls.length).toBeGreaterThan(1);
  });

  it("reports unverifiable when a candidate year is not cached", async () => {
    mocks.getCachedToursOnly.mockResolvedValue(null);
    await expect(checkDetailUrl(new URL(DETAIL_URL))).resolves.toBe("unverifiable");
  });
});

describe("cachedFetchDetail", () => {
  it("parses a saved (trimmed) SAC detail page", async () => {
    // Refresh with `node scripts/update-sac-fixtures.mjs`.
    const html = readFileSync(new URL("./scrape/__fixtures__/tour-detail.html", import.meta.url), "utf8");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(html, { status: 200 })));
    const detail = await cachedFetchDetail(DETAIL_URL);
    expect(detail).toMatchObject({
      travel_route: "ÖV",
      equipment: "Komplette Skitourenausrüstung mit Schaufel, Sonde und 3-Antennen-LVS-Gerät.",
      registration_start: "2024-11-18",
      accommodation: null,
    });
    expect(detail.costs).toMatch(/^CHF 60/);
    expect(detail.route_details).toMatch(/^Mi: Vom Oberalppass/);
    expect(detail.additional_info).toMatch(/Gruppen/);
  });

  it("never fetches when SCRAPE_DISABLED=1, rejecting so nothing is cached", async () => {
    vi.stubEnv("SCRAPE_DISABLED", "1");
    const fetchMock = vi.fn().mockResolvedValue(new Response("<html></html>", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    try {
      await expect(cachedFetchDetail(DETAIL_URL)).rejects.toThrow("SCRAPE_DISABLED");
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("rejects on an upstream error so the failure is not cached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("down", { status: 503 })));
    await expect(cachedFetchDetail(DETAIL_URL)).rejects.toThrow("503");
  });

  it("aborts when the response body stalls past the timeout", async () => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init: RequestInit) => {
        // Headers arrive at once; the body never finishes until the request is aborted.
        const body = new ReadableStream({
          start(controller) {
            init.signal?.addEventListener("abort", () => controller.error(new DOMException("aborted", "AbortError")));
          },
        });
        return Promise.resolve(new Response(body, { status: 200 }));
      }),
    );
    const pending = cachedFetchDetail(DETAIL_URL);
    const assertion = expect(pending).rejects.toThrow("aborted");
    await vi.advanceTimersByTimeAsync(10_000);
    await assertion;
    vi.useRealTimers();
  });

  it("rejects on a network error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expect(cachedFetchDetail(DETAIL_URL)).rejects.toThrow();
  });

  describe("redirects", () => {
    const page = `<table id="droptours-detail"><tr><td class="touren_bold">Kosten</td><td>CHF 50.-</td></tr></table>`;
    const redirect = (location: string, status = 301) => new Response(null, { status, headers: { location } });

    it("follows a redirect to another sac-uto.ch host", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(redirect("https://www.sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail&x=1"))
        .mockResolvedValueOnce(new Response(page, { status: 200 }));
      vi.stubGlobal("fetch", fetchMock);

      await expect(cachedFetchDetail(DETAIL_URL)).resolves.toMatchObject({ costs: "CHF 50.-" });
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[1]?.[0]).toBe(
        "https://www.sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail&x=1",
      );
      // fetch must not follow redirects by itself, or the target couldn't be checked.
      for (const [, init] of fetchMock.mock.calls) {
        expect((init as RequestInit).redirect).toBe("manual");
      }
    });

    it("follows a relative redirect", async () => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(redirect("/de/aktivitaeten/touren-und-kurse/?page=detail&x=2", 302))
        .mockResolvedValueOnce(new Response(page, { status: 200 }));
      vi.stubGlobal("fetch", fetchMock);

      await expect(cachedFetchDetail(DETAIL_URL)).resolves.toMatchObject({ costs: "CHF 50.-" });
      expect(fetchMock.mock.calls[1]?.[0]).toBe("https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail&x=2");
    });

    it.each([
      ["another host", "https://evil.example/steal"],
      ["a look-alike host", "https://sac-uto.ch.evil.example/x"],
      ["plain http", "http://sac-uto.ch/x"],
      ["no location", ""],
    ])("refuses a redirect to %s without fetching it", async (_case, location) => {
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce(location ? redirect(location) : new Response(null, { status: 302 }));
      vi.stubGlobal("fetch", fetchMock);

      await expect(cachedFetchDetail(DETAIL_URL)).rejects.toThrow(/redirect/i);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    it("gives up after a few redirects", async () => {
      const fetchMock = vi.fn().mockImplementation(async () => redirect("https://www.sac-uto.ch/loop"));
      vi.stubGlobal("fetch", fetchMock);

      await expect(cachedFetchDetail(DETAIL_URL)).rejects.toThrow(/redirect/i);
      expect(fetchMock).toHaveBeenCalledTimes(4); // the request plus 3 redirects
    });
  });

  it.each([
    ["Online von Mi 3. Juni 2026 bis Fr 5. Juni 2026", "2026-06-03"],
    ["Online von Mo 7. Sep. 2026 bis Di 8. Sep. 2026", "2026-09-07"],
    ["Online von Mo 7. September 2026 bis Di 8. September 2026", "2026-09-07"],
  ])("reads the registration start from %s", async (text, expected) => {
    const html = `<table id="droptours-detail"><tr><td class="touren_bold">Anmeldung</td><td>${text}</td></tr></table>`;
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(html, { status: 200 })));
    await expect(cachedFetchDetail(DETAIL_URL)).resolves.toMatchObject({ registration_start: expected });
  });

  it("parses labelled cells from the detail page", async () => {
    const html = `<table id="droptours-detail">
      <tr><td class="touren_bold">Kosten</td><td>CHF 50.-<br>inkl. Hütte</td></tr>
      <tr><td class="touren_bold">Anmeldung</td><td>Online von Do 1. Jan. 2026 bis Fr 2. Jan. 2026</td></tr>
    </table>`;
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(html, { status: 200 })));
    await expect(cachedFetchDetail(DETAIL_URL)).resolves.toMatchObject({
      costs: "CHF 50.-\ninkl. Hütte",
      registration_start: "2026-01-01",
      route_details: null,
    });
  });
});

describe("detail page cache", () => {
  it("reuses a detail page for one day, like the nightly refresh of the tour lists", () => {
    expect(TOUR_DETAIL_CACHE_SECONDS).toBe(24 * 60 * 60);
    expect(mocks.cacheOptions).toEqual([{ revalidate: TOUR_DETAIL_CACHE_SECONDS }]);
  });
});
