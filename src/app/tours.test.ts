import { DynamicServerError } from "next/dist/client/components/hooks-server-context";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  redisGet: vi.fn(),
  scrapeTours: vi.fn(),
}));

vi.mock("@/lib/redis", () => ({ redis: { get: mocks.redisGet, set: vi.fn() } }));
vi.mock("@/app/api/scrape/_scraper", () => ({ scrapeTours: mocks.scrapeTours }));

import { LIVE_YEAR_MEMORY_TTL_MS, getCachedToursOnly, resolveTours } from "./tours";

const TOUR = {
  date: "Sa 6. Juni",
  start_date: "2026-06-06",
  duration_days: 1,
  tour_type: "Ht",
  difficulty: "WS",
  group: ["Alle"],
  title: "Tour",
  leader: "Muster Max",
  status: "open",
  detail_url: null,
  isPast: false,
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

beforeEach(() => {
  mocks.redisGet.mockReset();
  mocks.scrapeTours.mockReset();
});

describe("getCachedToursOnly", () => {
  it("returns null on a cache miss without scraping SAC", async () => {
    mocks.redisGet.mockResolvedValue(null);
    await expect(getCachedToursOnly("2019")).resolves.toBeNull();
    expect(mocks.scrapeTours).not.toHaveBeenCalled();
  });

  it("returns tours from Redis and serves repeats from memory", async () => {
    mocks.redisGet.mockResolvedValue([TOUR]);
    await expect(getCachedToursOnly("2020")).resolves.toEqual([TOUR]);
    await expect(getCachedToursOnly("2020")).resolves.toEqual([TOUR]);
    expect(mocks.redisGet).toHaveBeenCalledTimes(1);
    expect(mocks.scrapeTours).not.toHaveBeenCalled();
  });

  it("treats Redis errors as a miss", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.redisGet.mockRejectedValue(new Error("down"));
    await expect(getCachedToursOnly("2021")).resolves.toBeNull();
    expect(mocks.scrapeTours).not.toHaveBeenCalled();
  });
});

// The memory cache is module-level, so each test below uses its own year.
describe("memory cache expiry", () => {
  const HOUR = 60 * 60 * 1000;
  const DAY = 24 * HOUR;

  it("re-reads current/next year from Redis after one hour, so the nightly refresh is picked up", async () => {
    vi.useFakeTimers({ now: new Date("2026-06-15T10:00:00Z") });
    mocks.redisGet.mockResolvedValue([TOUR]);
    await getCachedToursOnly("2026");
    vi.advanceTimersByTime(LIVE_YEAR_MEMORY_TTL_MS - 1000);
    await getCachedToursOnly("2026");
    expect(mocks.redisGet).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2000);
    await getCachedToursOnly("2026");
    expect(mocks.redisGet).toHaveBeenCalledTimes(2);
  });

  it("keeps historical years in memory for 7 days", async () => {
    vi.useFakeTimers({ now: new Date("2026-06-15T10:00:00Z") });
    mocks.redisGet.mockResolvedValue([TOUR]);
    await getCachedToursOnly("2016");
    vi.advanceTimersByTime(6 * DAY);
    await getCachedToursOnly("2016");
    expect(mocks.redisGet).toHaveBeenCalledTimes(1);
  });

  it("serves the expired memory copy when Redis has nothing, without scraping", async () => {
    vi.useFakeTimers({ now: new Date("2026-06-15T10:00:00Z") });
    mocks.redisGet.mockResolvedValueOnce([TOUR]).mockResolvedValue(null);
    await resolveTours("2027");
    vi.advanceTimersByTime(2 * HOUR);
    await expect(resolveTours("2027")).resolves.toEqual([TOUR]);
    await expect(getCachedToursOnly("2027")).resolves.toEqual([TOUR]);
    expect(mocks.scrapeTours).not.toHaveBeenCalled();
  });

  it("scrapes again once the memory copy is older than 7 days and Redis has nothing", async () => {
    vi.useFakeTimers({ now: new Date("2030-06-15T10:00:00Z") });
    const fresh = { ...TOUR, title: "Fresh" };
    mocks.redisGet.mockResolvedValueOnce([TOUR]).mockResolvedValue(null);
    mocks.scrapeTours.mockResolvedValue([fresh]);
    await resolveTours("2030");
    vi.advanceTimersByTime(8 * DAY);
    await expect(getCachedToursOnly("2030")).resolves.toBeNull();
    await expect(resolveTours("2030")).resolves.toEqual([fresh]);
    expect(mocks.scrapeTours).toHaveBeenCalledTimes(1);
  });
});

describe("Next.js dynamic rendering signals", () => {
  // During a static prerender, Next throws DynamicServerError from no-store fetches
  // (which Upstash uses). Treating it as a Redis failure used to make every build
  // scrape the current year from sac-uto.ch.
  it("propagates Next's dynamic-rendering error instead of treating it as a cache miss", async () => {
    mocks.redisGet.mockRejectedValue(new DynamicServerError("Route / used no-store fetch"));
    await expect(getCachedToursOnly("2017")).rejects.toBeInstanceOf(DynamicServerError);
    await expect(resolveTours("2018")).rejects.toBeInstanceOf(DynamicServerError);
    expect(mocks.scrapeTours).not.toHaveBeenCalled();
  });
});
