import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  scrapeTours: vi.fn(),
  replaceCachedTours: vi.fn(),
  backfillTourCounts: vi.fn(),
  redisGet: vi.fn(),
  redisTtl: vi.fn(),
  redisReadOnly: false,
}));

vi.mock("@/server/redis", () => ({
  redis: { get: mocks.redisGet, ttl: mocks.redisTtl, set: vi.fn(), mget: vi.fn() },
  get redisReadOnly() {
    return mocks.redisReadOnly;
  },
}));
vi.mock("@/server/scrape/scraper", async (importOriginal) => ({
  ...(await importOriginal<typeof ScraperModule>()),
  scrapeTours: mocks.scrapeTours,
}));
vi.mock("@/server/tours", () => ({
  replaceCachedTours: mocks.replaceCachedTours,
  backfillTourCounts: mocks.backfillTourCounts,
}));

import type * as ScraperModule from "@/server/scrape/scraper";
import { GET } from "./route";

const SECRET = "s3cret-value";

function request(authorization?: string, ip = "203.0.113.7") {
  const headers: Record<string, string> = { "x-forwarded-for": ip };
  if (authorization !== undefined) {
    headers.authorization = authorization;
  }
  return new Request("https://uto-touren.test/api/cron/warm-cache", { headers });
}

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", SECRET);
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  // Backfill already complete: the job refreshes the current and next year.
  mocks.redisGet.mockReset().mockResolvedValue(true);
  // The previous year is already stored permanently (no expiry).
  mocks.redisTtl.mockReset().mockResolvedValue(-1);
  mocks.scrapeTours.mockReset().mockResolvedValue([]);
  mocks.replaceCachedTours.mockReset().mockResolvedValue({ written: true });
  mocks.backfillTourCounts.mockReset().mockResolvedValue([]);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("GET /api/cron/warm-cache auth", () => {
  it.each([
    ["no header", undefined],
    ["wrong secret", "Bearer wrong"],
    ["secret as a prefix", `Bearer ${SECRET}x`],
    ["missing Bearer", SECRET],
  ])("rejects %s with 401", async (_case, header) => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = await GET(request(header));
    expect(res.status).toBe(401);
    expect(mocks.scrapeTours).not.toHaveBeenCalled();
  });

  it("does not log the client IP of rejected requests", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await GET(request("Bearer wrong", "203.0.113.7"));
    expect(JSON.stringify(warn.mock.calls)).not.toContain("203.0.113.7");
  });

  it("accepts the correct secret", async () => {
    const res = await GET(request(`Bearer ${SECRET}`));
    expect(res.status).toBe(200);
    expect(mocks.scrapeTours).toHaveBeenCalledTimes(2);
  });
});

describe("GET /api/cron/warm-cache with the read-only Redis token", () => {
  afterEach(() => {
    mocks.redisReadOnly = false;
  });

  it("refuses to scrape, because the result could not be stored", async () => {
    mocks.redisReadOnly = true;
    const res = await GET(request(`Bearer ${SECRET}`));
    expect(res.status).toBe(409);
    expect(mocks.scrapeTours).not.toHaveBeenCalled();
    expect(mocks.replaceCachedTours).not.toHaveBeenCalled();
  });

  it("still answers ?status=check", async () => {
    mocks.redisReadOnly = true;
    const req = new Request("https://uto-touren.test/api/cron/warm-cache?status=check", {
      headers: { authorization: `Bearer ${SECRET}` },
    });
    const res = await GET(req);
    expect(res.status).toBe(200);
    expect(mocks.scrapeTours).not.toHaveBeenCalled();
  });
});

describe("GET /api/cron/warm-cache status codes", () => {
  it("returns 500 when a year fails, so Vercel marks the run as failed", async () => {
    mocks.scrapeTours.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error("SAC down"));
    const res = await GET(request(`Bearer ${SECRET}`));
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ ok: false, failedTasks: 1 });
  });

  it("returns 500 when a refused cache write fails a year", async () => {
    mocks.replaceCachedTours.mockResolvedValueOnce({ written: false, reason: "scraped 0 tours, cached 100" });
    const res = await GET(request(`Bearer ${SECRET}`));
    expect(res.status).toBe(500);
  });
});

describe("GET /api/cron/warm-cache tour counts", () => {
  it("fills in missing tour counts after scraping and reports them", async () => {
    mocks.backfillTourCounts.mockResolvedValue(["2015", "2016"]);
    const res = await GET(request(`Bearer ${SECRET}`));
    expect(mocks.backfillTourCounts).toHaveBeenCalledTimes(1);
    expect(await res.json()).toMatchObject({ ok: true, backfilledCounts: ["2015", "2016"] });
  });

  it("doesn't fail the run when the count backfill throws", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.backfillTourCounts.mockRejectedValue(new Error("down"));
    const res = await GET(request(`Bearer ${SECRET}`));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, backfilledCounts: [] });
  });
});

describe("GET /api/cron/warm-cache previous year after New Year", () => {
  const scrapedYears = () => mocks.scrapeTours.mock.calls.map(([task]) => (task as { year: string }).year);

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2027-01-03T23:05:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("scrapes the previous year while its cached tours still expire", async () => {
    mocks.redisTtl.mockResolvedValue(345_600);
    const res = await GET(request(`Bearer ${SECRET}`));
    expect(res.status).toBe(200);
    expect(mocks.redisTtl).toHaveBeenCalledWith("2026");
    expect(scrapedYears()).toEqual(["2027", "2028", "2026"]);
  });

  it("scrapes the previous year when it has already expired", async () => {
    mocks.redisTtl.mockResolvedValue(-2);
    await GET(request(`Bearer ${SECRET}`));
    expect(scrapedYears()).toEqual(["2027", "2028", "2026"]);
  });

  it("skips the previous year once it is stored without expiry", async () => {
    mocks.redisTtl.mockResolvedValue(-1);
    await GET(request(`Bearer ${SECRET}`));
    expect(scrapedYears()).toEqual(["2027", "2028"]);
  });

  it("skips the previous year when Redis can't tell", async () => {
    mocks.redisTtl.mockRejectedValue(new Error("Redis down"));
    await GET(request(`Bearer ${SECRET}`));
    expect(scrapedYears()).toEqual(["2027", "2028"]);
  });
});
