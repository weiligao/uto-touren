import { Redis } from "@upstash/redis";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeUpstash } from "../../e2e/fake-upstash";

vi.mock("@/server/redis", async () => {
  const upstash = await import("@upstash/redis");
  return { redis: new upstash.Redis({ url: "https://fake-upstash.test", token: "test", retry: false }) };
});

import { YEARS } from "@/lib/constants";
import type { Tour } from "@/lib/types";
import { checkCacheHealth } from "./cache-health";
import { KEY_PREFIX } from "./keys";
import { moveTourCache } from "./old-keys";
import { getCachedToursOnly, getTotalTourCount } from "./tours";

const DAY_SECONDS = 24 * 60 * 60;
const redis = new Redis({ url: "https://fake-upstash.test", token: "test", retry: false });
const currentYear = String(new Date().getFullYear());

const tour = (year: string): Tour => ({
  date: "Sa 6. Juni",
  start_date: `${year}-06-06`,
  duration_days: 1,
  tour_type: "Ht",
  difficulty: "WS",
  group: ["Alle"],
  title: `Tour ${year}`,
  leader: "Muster Max",
  status: "open",
  detail_url: null,
  isPast: false,
});

let fake: ReturnType<typeof createFakeUpstash>;

/** The whole tour cache under its old names, beside an account. */
beforeEach(async () => {
  fake = createFakeUpstash();
  vi.stubGlobal("fetch", fake.fetch);
  for (const year of YEARS) {
    await redis.set(year, [tour(year)], Number(year) >= Number(currentYear) ? { ex: 6 * DAY_SECONDS } : {});
    await redis.set(`scraped_year:${year}`, "2026-03-29T00:00:00.000Z");
    await redis.hset("tour_counts", { [year]: 1 });
  }
  await redis.set("full_scrape_complete", true);
  await redis.set("full_scrape_complete_at", "2026-03-29T00:00:00.000Z");
  await redis.hset("user:u1", { created: 1 });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the tour cache under its old keys", () => {
  it("is read until it is moved", async () => {
    await expect(getCachedToursOnly("2014")).resolves.toEqual([tour("2014")]);
    await expect(getTotalTourCount()).resolves.toBe(YEARS.length);
    await expect(checkCacheHealth()).resolves.toMatchObject({ ok: true });
  });

  it("is moved whole, with its expiry, and nothing else", async () => {
    const before = new Map(
      [...fake.data].map(([key, entry]) => [key === "user:u1" ? key : `${KEY_PREFIX}${key}`, entry]),
    );
    await moveTourCache(redis);
    expect(new Map(fake.data)).toEqual(before);

    await expect(getCachedToursOnly("2015")).resolves.toEqual([tour("2015")]);
    await expect(getTotalTourCount()).resolves.toBe(YEARS.length);
    await expect(checkCacheHealth()).resolves.toMatchObject({ ok: true });
  });

  it("doesn't replace tours already stored under the new key", async () => {
    await redis.set(`${KEY_PREFIX}${currentYear}`, []);
    await moveTourCache(redis);
    await expect(redis.get(`${KEY_PREFIX}${currentYear}`)).resolves.toEqual([]);
  });

  it("is moved only once", async () => {
    await moveTourCache(redis);
    const after = new Map(fake.data);
    await moveTourCache(redis);
    expect(new Map(fake.data)).toEqual(after);
  });
});
