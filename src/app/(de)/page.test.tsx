import type { Tour } from "@/lib/types";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCachedToursOnly: vi.fn(),
  resolveTours: vi.fn(),
  getTotalTourCount: vi.fn(),
}));

vi.mock("@/server/tours", () => ({
  getCachedToursOnly: mocks.getCachedToursOnly,
  resolveTours: mocks.resolveTours,
  getTotalTourCount: mocks.getTotalTourCount,
}));
// The client component isn't rendered here; only the props the page passes to it matter.
vi.mock("@/app/HomeClient", () => ({ default: () => null }));

import Home from "./page";

function tour(start_date: string): Tour {
  return {
    date: "",
    start_date,
    duration_days: 1,
    tour_type: "Ht",
    difficulty: "WS",
    group: ["Alle"],
    title: start_date,
    leader: "",
    status: "open",
    detail_url: null,
    isPast: false,
  };
}

type HomeClientProps = { initialTours: Tour[]; totalTourCount: number | null };

/** Find the props the page passes to HomeClient. */
function homeClientProps(node: unknown): HomeClientProps | undefined {
  if (!node || typeof node !== "object") {
    return undefined;
  }
  const props = (node as ReactElement<Partial<HomeClientProps> & { children?: unknown }>).props;
  if (props.initialTours) {
    return props as HomeClientProps;
  }
  const children = Array.isArray(props.children) ? props.children : [props.children];
  for (const child of children) {
    const found = homeClientProps(child);
    if (found) {
      return found;
    }
  }
  return undefined;
}

function initialTours(node: unknown): Tour[] | undefined {
  return homeClientProps(node)?.initialTours;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-15T10:00:00Z"));
  mocks.getCachedToursOnly.mockReset();
  mocks.resolveTours.mockReset();
  mocks.getTotalTourCount.mockReset().mockResolvedValue(null);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("home page", () => {
  it("reads the current and next year from the cache and never scrapes", async () => {
    mocks.getCachedToursOnly.mockImplementation(async (year: string) =>
      year === "2026" ? [tour("2026-01-10"), tour("2026-07-01")] : [tour("2027-02-01")],
    );

    const page = await Home();

    expect(mocks.resolveTours).not.toHaveBeenCalled();
    expect(mocks.getCachedToursOnly.mock.calls.map(([year]) => year as string).sort()).toEqual(["2026", "2027"]);
    // Only upcoming tours are sent.
    expect(initialTours(page)?.map((t) => t.start_date)).toEqual(["2026-07-01", "2027-02-01"]);
  });

  it("renders without the years that aren't cached or can't be read", async () => {
    mocks.getCachedToursOnly.mockImplementation(async (year: string) => {
      if (year === "2026") {
        return null;
      }
      throw new Error("Redis down");
    });

    const page = await Home();

    expect(mocks.resolveTours).not.toHaveBeenCalled();
    expect(initialTours(page)).toEqual([]);
  });

  it("passes the total of every year's tours, not only the years it reads", async () => {
    mocks.getCachedToursOnly.mockResolvedValue([tour("2026-07-01")]);
    mocks.getTotalTourCount.mockResolvedValue(13_512);

    const page = await Home();

    expect(homeClientProps(page)?.totalTourCount).toBe(13_512);
  });
});
