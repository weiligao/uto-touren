import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ ttl: vi.fn(), redisEnabled: true }));

vi.mock("@/server/redis", () => ({
  get redis() {
    return mocks.redisEnabled ? { ttl: mocks.ttl } : null;
  },
}));

import { GET } from "./route";

const DAY = 86_400;
const WEEK = 7 * DAY;
/** Remaining TTL of a key written this many hours ago with the 7-day TTL. */
const writtenHoursAgo = (hours: number) => WEEK - hours * 3600;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-15T06:00:00Z"));
  mocks.redisEnabled = true;
  mocks.ttl.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function serveTtls(ttls: Record<string, number>) {
  mocks.ttl.mockImplementation(async (key: string) => ttls[key.replace("uto-touren:", "")] ?? -2);
}

describe("GET /api/health", () => {
  it("is healthy when the current and next year were refreshed within 48 hours", async () => {
    serveTtls({ "2026": writtenHoursAgo(7), "2027": writtenHoursAgo(30) });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, s-maxage=300");
    expect(await res.json()).toEqual({
      ok: true,
      maxAgeHours: 48,
      years: [
        { year: "2026", ageHours: 7, ok: true },
        { year: "2027", ageHours: 30, ok: true },
      ],
    });
    expect(mocks.ttl.mock.calls.map(([key]) => key as string)).toEqual(["uto-touren:2026", "uto-touren:2027"]);
  });

  it("is unhealthy when a year is older than 48 hours", async () => {
    serveTtls({ "2026": writtenHoursAgo(49), "2027": writtenHoursAgo(1) });
    const res = await GET();
    expect(res.status).toBe(503);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    const body = (await res.json()) as { ok: boolean; years: Array<{ year: string; ok: boolean; problem?: string }> };
    expect(body.ok).toBe(false);
    expect(body.years[0]).toMatchObject({ year: "2026", ageHours: 49, ok: false, problem: "older than 48 hours" });
  });

  it.each([
    ["missing", -2, "not cached"],
    ["without expiry", -1, "cached without the expected expiry"],
  ])("is unhealthy when a year is %s", async (_case, ttl, problem) => {
    serveTtls({ "2026": ttl, "2027": writtenHoursAgo(1) });
    const res = await GET();
    expect(res.status).toBe(503);
    expect(((await res.json()) as { years: Array<{ problem?: string }> }).years[0]?.problem).toBe(problem);
  });

  describe("after New Year, when the last refresh of the old year didn't cover the new next year", () => {
    it("is healthy on January 1 while the new next year isn't cached yet", async () => {
      vi.setSystemTime(new Date("2027-01-01T06:00:00Z"));
      serveTtls({ "2026": writtenHoursAgo(7), "2027": writtenHoursAgo(7) });
      const res = await GET();
      expect(res.status).toBe(200);
      expect(((await res.json()) as { years: unknown }).years).toEqual([
        { year: "2027", ageHours: 7, ok: true },
        { year: "2028", ageHours: null, ok: true },
      ]);
    });

    it.each([
      ["the current year is stale", "2027-01-01T06:00:00Z", { "2027": writtenHoursAgo(49) }],
      ["the current year is missing", "2027-01-01T06:00:00Z", { "2028": writtenHoursAgo(1) }],
      ["the next year is still missing on January 3", "2027-01-03T06:00:00Z", { "2027": writtenHoursAgo(7) }],
    ])("is unhealthy when %s", async (_case, now, ttls) => {
      vi.setSystemTime(new Date(now));
      serveTtls(ttls);
      expect((await GET()).status).toBe(503);
    });
  });

  it("is unhealthy when Redis can't be read", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    mocks.ttl.mockRejectedValue(new Error("down"));
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, error: "Cache unavailable" });
  });

  it("is unhealthy without a cache", async () => {
    mocks.redisEnabled = false;
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, error: "No cache configured" });
  });
});
