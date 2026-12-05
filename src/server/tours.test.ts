import type { Tour } from "@/lib/types";
import { DynamicServerError } from "next/dist/client/components/hooks-server-context";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  redisGet: vi.fn(),
  redisSet: vi.fn(),
  redisHset: vi.fn(),
  redisHgetall: vi.fn(),
  scrapeTours: vi.fn(),
  redisReadOnly: false,
}));

vi.mock("@/server/redis", () => ({
  redis: { get: mocks.redisGet, set: mocks.redisSet, hset: mocks.redisHset, hgetall: mocks.redisHgetall },
  get redisReadOnly() {
    return mocks.redisReadOnly;
  },
}));
vi.mock("@/server/scrape/scraper", async (importOriginal) => ({
  ...(await importOriginal<typeof ScraperModule>()),
  scrapeTours: mocks.scrapeTours,
}));

import type * as ScraperModule from "@/server/scrape/scraper";
import { UpstreamError } from "@/server/scrape/scraper";
import { YEARS } from "@/lib/constants";
import {
  backfillTourCounts,
  getCachedToursOnly,
  getTotalTourCount,
  isImplausibleShrink,
  LIVE_YEAR_MEMORY_TTL_MS,
  ON_DEMAND_SCRAPE_LOCK_SECONDS,
  replaceCachedTours,
  resolveTours,
} from "./tours";

const TOUR: Tour = {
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
  mocks.redisSet.mockReset().mockResolvedValue("OK");
  mocks.redisHset.mockReset().mockResolvedValue(1);
  mocks.redisHgetall.mockReset();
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

describe("isImplausibleShrink", () => {
  it("flags losing more than half of a year's tours", () => {
    expect(isImplausibleShrink(1400, 0)).toBe(true);
    expect(isImplausibleShrink(1400, 600)).toBe(true);
    expect(isImplausibleShrink(1400, 700)).toBe(false);
    expect(isImplausibleShrink(1400, 1500)).toBe(false);
  });

  it("ignores years with too few cached tours to judge", () => {
    expect(isImplausibleShrink(0, 0)).toBe(false);
    expect(isImplausibleShrink(10, 0)).toBe(false);
  });
});

describe("replaceCachedTours", () => {
  const many = (n: number) => Array.from({ length: n }, () => TOUR);

  it("writes when the new list is not much smaller", async () => {
    mocks.redisGet.mockResolvedValue(many(100));
    await expect(replaceCachedTours("2026", many(95))).resolves.toEqual({ written: true });
    expect(mocks.redisSet).toHaveBeenCalledWith("2026", many(95), expect.anything());
  });

  it("keeps the cached year when the scrape lost most tours", async () => {
    mocks.redisGet.mockResolvedValue(many(100));
    const result = await replaceCachedTours("2026", []);
    expect(result).toEqual({ written: false, reason: "scraped 0 tours, cached 100" });
    expect(mocks.redisSet).not.toHaveBeenCalled();
  });

  it("writes a first scrape when nothing is cached", async () => {
    mocks.redisGet.mockResolvedValue(null);
    await expect(replaceCachedTours("2026", many(3))).resolves.toEqual({ written: true });
  });

  it("refuses to write when the cached year cannot be read", async () => {
    mocks.redisGet.mockRejectedValue(new Error("redis down"));
    const result = await replaceCachedTours("2026", many(3));
    expect(result.written).toBe(false);
    expect(mocks.redisSet).not.toHaveBeenCalled();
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

describe("on-demand scrape lock", () => {
  it("takes a per-year lock in Redis before scraping", async () => {
    mocks.redisGet.mockResolvedValue(null);
    mocks.scrapeTours.mockResolvedValue([TOUR]);
    await expect(resolveTours("2014")).resolves.toEqual([TOUR]);
    expect(mocks.redisSet).toHaveBeenCalledWith("scrape-lock:2014", expect.any(String), {
      nx: true,
      ex: ON_DEMAND_SCRAPE_LOCK_SECONDS,
    });
    expect(mocks.scrapeTours).toHaveBeenCalledTimes(1);
  });

  it("does not scrape when another request holds the lock", async () => {
    mocks.redisGet.mockResolvedValue(null);
    mocks.redisSet.mockResolvedValue(null); // SET NX: key already exists
    const error = await resolveTours("2015").catch((e: unknown) => e);
    expect(error).toBeInstanceOf(UpstreamError);
    expect((error as UpstreamError).httpStatus).toBe(503);
    expect(mocks.scrapeTours).not.toHaveBeenCalled();
  });

  it("still scrapes when the lock cannot be taken because Redis fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.redisGet.mockResolvedValue(null);
    mocks.redisSet.mockRejectedValue(new Error("redis down"));
    mocks.scrapeTours.mockResolvedValue([TOUR]);
    await expect(resolveTours("2019")).resolves.toEqual([TOUR]);
  });

  it("writes the scraped year to Redis before returning it", async () => {
    mocks.redisGet.mockResolvedValue(null);
    mocks.scrapeTours.mockResolvedValue([TOUR]);
    let releaseWrite!: () => void;
    mocks.redisSet.mockImplementation((key: string) =>
      key === "2016"
        ? new Promise((resolve) => {
            releaseWrite = () => resolve("OK");
          })
        : Promise.resolve("OK"),
    );

    let settled = false;
    const result = resolveTours("2016").then((tours) => {
      settled = true;
      return tours;
    });
    await vi.waitFor(() => expect(mocks.redisSet).toHaveBeenCalledWith("2016", [TOUR], {}));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(settled).toBe(false);

    releaseWrite();
    await expect(result).resolves.toEqual([TOUR]);
  });

  it("never scrapes with a read-only Redis token, where the lock and the result can't be stored", async () => {
    mocks.redisReadOnly = true;
    try {
      vi.spyOn(console, "warn").mockImplementation(() => {});
      mocks.redisGet.mockResolvedValue(null);
      mocks.redisSet.mockRejectedValue(new Error("NOPERM this user has no permissions to run the 'set' command"));
      mocks.scrapeTours.mockResolvedValue([TOUR]);
      const error = await resolveTours("2017").catch((e: unknown) => e);
      expect(error).toBeInstanceOf(UpstreamError);
      expect((error as UpstreamError).httpStatus).toBe(503);
      expect(mocks.scrapeTours).not.toHaveBeenCalled();
    } finally {
      mocks.redisReadOnly = false;
    }
  });

  it("still serves cached years with a read-only Redis token", async () => {
    mocks.redisReadOnly = true;
    try {
      mocks.redisGet.mockResolvedValue([TOUR]);
      await expect(resolveTours("2018")).resolves.toEqual([TOUR]);
    } finally {
      mocks.redisReadOnly = false;
    }
  });

  it("is not needed when the year is cached", async () => {
    mocks.redisGet.mockResolvedValue([TOUR]);
    await resolveTours("2012");
    expect(mocks.redisSet).not.toHaveBeenCalled();
  });
});

describe("tour counts", () => {
  const allCounts = (count: number) => Object.fromEntries(YEARS.map((year) => [year, count]));

  it("records the year's tour count whenever tours are written", async () => {
    mocks.redisGet.mockResolvedValue(null);
    await replaceCachedTours("2018", [TOUR, TOUR, TOUR]);
    expect(mocks.redisHset).toHaveBeenCalledWith("tour_counts", { "2018": 3 });
  });

  it("sums the counts of every year", async () => {
    mocks.redisHgetall.mockResolvedValue(allCounts(10));
    await expect(getTotalTourCount()).resolves.toBe(10 * YEARS.length);
  });

  it("returns null while a year has no count, rather than a total that is too small", async () => {
    const counts: Record<string, number> = allCounts(10);
    delete counts["2015"];
    mocks.redisHgetall.mockResolvedValue(counts);
    await expect(getTotalTourCount()).resolves.toBeNull();
  });

  it("returns null when Redis has no counts or fails", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.redisHgetall.mockResolvedValueOnce(null);
    await expect(getTotalTourCount()).resolves.toBeNull();
    mocks.redisHgetall.mockRejectedValueOnce(new Error("down"));
    await expect(getTotalTourCount()).resolves.toBeNull();
  });

  // The memory cache is module-level, so these use years no other test caches.
  it("backfills counts for cached years that have none, without scraping", async () => {
    const counts: Record<string, number> = allCounts(10);
    delete counts["2013"];
    mocks.redisHgetall.mockResolvedValue(counts);
    mocks.redisGet.mockImplementation(async (key: string) => (key === "2013" ? [TOUR, TOUR] : null));
    await expect(backfillTourCounts()).resolves.toEqual(["2013"]);
    expect(mocks.redisHset).toHaveBeenCalledWith("tour_counts", { "2013": 2 });
    expect(mocks.scrapeTours).not.toHaveBeenCalled();
  });

  it("leaves a year without count while it is not cached", async () => {
    const counts: Record<string, number> = allCounts(10);
    delete counts["2022"];
    mocks.redisHgetall.mockResolvedValue(counts);
    mocks.redisGet.mockResolvedValue(null);
    await expect(backfillTourCounts()).resolves.toEqual([]);
    expect(mocks.redisHset).not.toHaveBeenCalled();
  });
});
