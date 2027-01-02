import type { Tour } from "@/lib/types";
import type * as NextNavigation from "next/navigation";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getCachedToursOnly: vi.fn(),
  resolveTours: vi.fn(),
}));

// Rendered outside the app router: the language switch's useRouter needs a stand-in.
// Everything else (notFound) stays real.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof NextNavigation>()),
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/server/tours", () => ({
  getCachedToursOnly: mocks.getCachedToursOnly,
  resolveTours: mocks.resolveTours,
}));

import TourTypePageView, { generateMetadata } from "./page";

function tour(start_date: string, tour_type: string, title: string): Tour {
  return {
    date: "",
    start_date,
    duration_days: 1,
    tour_type,
    difficulty: "WS",
    group: ["Alle"],
    title,
    leader: "",
    status: "open",
    detail_url: `https://www.sac-uto.ch/de/aktivitaeten/touren-und-kurse/detail/${title}/`,
    isPast: false,
  };
}

const props = (slug: string) => ({ params: Promise.resolve({ slug }) });

async function render(slug: string): Promise<string> {
  return renderToStaticMarkup(await TourTypePageView(props(slug)));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-06-15T10:00:00Z"));
  mocks.getCachedToursOnly.mockReset();
  mocks.resolveTours.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("tour type page", () => {
  it("lists only upcoming tours of its types, in date order, from the cache without scraping", async () => {
    mocks.getCachedToursOnly.mockImplementation(async (year: string) =>
      year === "2026"
        ? [
            tour("2026-12-20", "Sk", "Spaeter"),
            tour("2026-01-10", "Sk", "Vorbei"),
            tour("2026-07-01", "Ht", "Hochtour"),
          ]
        : [tour("2027-01-05", "Sk", "Naechstes-Jahr"), tour("2026-12-01", "Sk", "Frueher")],
    );

    const html = await render("ski-tours");

    expect(mocks.resolveTours).not.toHaveBeenCalled();
    const titles = [...html.matchAll(/detail\/([^/]+)\//g)].map((m) => m[1]);
    expect(titles).toEqual(["Frueher", "Spaeter", "Naechstes-Jahr"]);
    expect(html).toContain("Skitouren der SAC-Sektion Uto");
    expect(html).toContain("3 ausgeschriebene Touren");
    expect(html).toContain('href="/?types=Sk"');
  });

  it("lists every upcoming tour in the HTML, not just the first page of the table", async () => {
    const many = Array.from({ length: 25 }, (_, i) =>
      tour(`2026-08-${String(i + 1).padStart(2, "0")}`, "Sk", `Tour-${i}`),
    );
    mocks.getCachedToursOnly.mockImplementation(async (year: string) => (year === "2026" ? many : []));

    const html = await render("ski-tours");

    expect([...html.matchAll(/detail\/(Tour-\d+)\//g)]).toHaveLength(25);
    expect(html).not.toContain("Mehr anzeigen");
  });

  it("shows the type column only on pages with several types", async () => {
    mocks.getCachedToursOnly.mockImplementation(async (year: string) =>
      year === "2026" ? [tour("2026-08-01", "Sk", "Ski"), tour("2026-08-02", "JS", "Jugend-Ski")] : [],
    );

    expect(await render("ski-tours")).not.toMatch(/<th[^>]*>Tourenart<\/th>/);
    expect(await render("youth-tours")).toMatch(/<th[^>]*>Tourenart<\/th>/);
  });

  it("shows an empty state that links to past tours when nothing is cached", async () => {
    mocks.getCachedToursOnly.mockResolvedValue(null);

    const html = await render("high-alpine-tours");

    expect(html).toContain("Zurzeit sind keine Hochtouren ausgeschrieben");
    expect(html).toContain('href="/?types=Ht&amp;showPast=true"');
  });

  it("has its own canonical URL and title", async () => {
    const metadata = await generateMetadata(props("climbing-tours"));
    expect(metadata.alternates?.canonical).toBe("/tours/climbing-tours");
    expect(metadata.title).toBe("Klettertouren der SAC-Sektion Uto");
  });

  it("returns 404 for an unknown slug", async () => {
    await expect(render("unbekannt")).rejects.toThrow(/NEXT_HTTP_ERROR_FALLBACK;404/);
    expect(mocks.getCachedToursOnly).not.toHaveBeenCalled();
  });
});
