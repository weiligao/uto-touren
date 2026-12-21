import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  checkRateLimit: vi.fn(),
  checkDetailUrl: vi.fn(),
  cachedFetchDetail: vi.fn(),
}));

vi.mock("@/server/rate-limit", () => ({ checkRateLimit: mocks.checkRateLimit }));
vi.mock("@/server/tour-detail", async (importOriginal) => ({
  ...(await importOriginal<typeof TourDetailModule>()),
  checkDetailUrl: mocks.checkDetailUrl,
  cachedFetchDetail: mocks.cachedFetchDetail,
}));
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

import type * as TourDetailModule from "@/server/tour-detail";
import { GET } from "./route";

const DETAIL_URL =
  "https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail&selected_jahr=2026&touren_nummer=1";
const DETAIL = {
  route_details: "Route",
  additional_info: null,
  equipment: null,
  travel_route: null,
  accommodation: null,
  costs: "CHF 100",
  registration_start: null,
};

const get = (url: string) =>
  GET(new NextRequest(`https://uto-touren.test/api/tour-detail?url=${encodeURIComponent(url)}`));

beforeEach(() => {
  mocks.checkRateLimit.mockReset().mockResolvedValue({ ok: true });
  mocks.checkDetailUrl.mockReset().mockResolvedValue("known");
  mocks.cachedFetchDetail.mockReset().mockResolvedValue(DETAIL);
});

describe("GET /api/tour-detail", () => {
  it("returns details with a CDN cache header", async () => {
    const res = await get(DETAIL_URL);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(DETAIL);
    expect(res.headers.get("Cache-Control")).toBe("public, s-maxage=3600, stale-while-revalidate=86400");
    expect(mocks.checkRateLimit).toHaveBeenCalledWith(expect.anything(), ["tourDetailApi"]);
  });

  it("rejects URLs outside sac-uto.ch before counting or fetching", async () => {
    const res = await get("https://example.com/?page=detail");
    expect(res.status).toBe(400);
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
    expect(mocks.cachedFetchDetail).not.toHaveBeenCalled();
  });

  it("returns 429 with Retry-After when rate limited, without fetching", async () => {
    mocks.checkRateLimit.mockResolvedValue({ ok: false, retryAfterSeconds: 42 });
    const res = await get(DETAIL_URL);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBe("42");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(mocks.checkDetailUrl).not.toHaveBeenCalled();
    expect(mocks.cachedFetchDetail).not.toHaveBeenCalled();
  });

  it("returns 404 for sac-uto.ch URLs that are not known tours, without fetching", async () => {
    mocks.checkDetailUrl.mockResolvedValue("unknown");
    const res = await get(`${DETAIL_URL}&x=1`);
    expect(res.status).toBe(404);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(mocks.cachedFetchDetail).not.toHaveBeenCalled();
  });

  it("still serves details when the tour data cannot be verified but the request was counted", async () => {
    mocks.checkDetailUrl.mockResolvedValue("unverifiable");
    const res = await get(DETAIL_URL);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(DETAIL);
  });

  it("returns 503 without fetching when neither the tour nor the rate limit can be checked", async () => {
    mocks.checkRateLimit.mockResolvedValue({ ok: true, failedOpen: true });
    mocks.checkDetailUrl.mockResolvedValue("unverifiable");
    const res = await get(DETAIL_URL);
    expect(res.status).toBe(503);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(mocks.cachedFetchDetail).not.toHaveBeenCalled();
  });

  it("serves a known tour when the rate limit failed open", async () => {
    mocks.checkRateLimit.mockResolvedValue({ ok: true, failedOpen: true });
    const res = await get(DETAIL_URL);
    expect(res.status).toBe(200);
  });

  it("does not let the CDN cache empty details from a failed fetch", async () => {
    mocks.cachedFetchDetail.mockRejectedValue(new Error("SAC down"));
    const res = await get(DETAIL_URL);
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
});
