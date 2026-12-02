import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ resolveTours: vi.fn() }));

vi.mock("@/server/tours", () => ({ resolveTours: mocks.resolveTours }));

import { UpstreamError } from "@/server/scrape/scraper";
import { GET } from "./route";

function request(year: string) {
  return new NextRequest(`https://uto-touren.test/api/scrape?year=${year}`);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-15T10:00:00Z"));
  mocks.resolveTours.mockReset().mockResolvedValue([]);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("GET /api/scrape cache headers", () => {
  it.each(["2026", "2027"])("lets the CDN cache the live year %s for an hour", async (year) => {
    const res = await GET(request(year));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400");
  });

  it("lets the CDN cache a past year for a week", async () => {
    const res = await GET(request("2020"));
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe(
      "public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800",
    );
  });

  it.each([
    ["scrape lock held", new UpstreamError("locked", 503), 503],
    ["SAC rate limit", new UpstreamError("slow down", 429), 429],
    ["SAC down", new UpstreamError("down", 502), 502],
    ["unexpected error", new Error("boom"), 500],
  ])("never caches errors (%s)", async (_case, error, status) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.resolveTours.mockRejectedValue(error);
    const res = await GET(request("2026"));
    expect(res.status).toBe(status);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("never caches an invalid year", async () => {
    const res = await GET(request("1999"));
    expect(res.status).toBe(400);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(mocks.resolveTours).not.toHaveBeenCalled();
  });
});
