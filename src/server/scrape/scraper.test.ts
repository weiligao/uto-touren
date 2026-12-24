import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const redisState = vi.hoisted(() => ({ readOnly: false }));
vi.mock("@/server/redis", () => ({
  get redisReadOnly() {
    return redisState.readOnly;
  },
}));

import { UpstreamError, allowedShortfall, scrapeTours } from "./scraper";

/** One SAC result row with the cell layout the parser expects (11 cells). */
function row(n: number): string {
  const day = (n % 28) + 1;
  return `<tr>
    <td class="status_1">Sa ${day}. Jun</td><td>Ht</td><td></td><td>WS</td><td>1 Tag</td>
    <td>Alle</td><td></td><td><a href="/de/x?touren_nummer=${n}">Tour ${n}</a></td><td></td><td></td><td>Leiter ${n}</td>
  </tr>`;
}

/** A SAC result page with `count` rows starting at `from`, and the pagination indicator for `total`. */
function page(from: number, count: number, total: number): string {
  const rows = Array.from({ length: count }, (_, i) => row(from + i)).join("");
  return `<div>${from + 1} - ${from + count} / ${total}</div><table>${rows}</table>`;
}

/** Mock fetch serving pages by offset; `pages` maps offset to HTML. */
function serve(pages: Record<number, string>) {
  const fetchMock = vi.fn(async (url: string) => {
    const offset = Number(new URL(url).searchParams.get("offset") ?? 0);
    return new Response(pages[offset] ?? "<table></table>", { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** Run a scrape to completion, fast-forwarding the delays between pages and retries. */
async function run(year = "2026") {
  const promise = scrapeTours({ year });
  const settled = promise.then(
    (tours) => ({ tours, error: null }),
    (error: unknown) => ({ tours: null, error }),
  );
  await vi.runAllTimersAsync();
  return settled;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("allowedShortfall", () => {
  it("allows at least 3 and otherwise 2% of the total", () => {
    expect(allowedShortfall(10)).toBe(3);
    expect(allowedShortfall(1400)).toBe(28);
  });
});

describe("scrapeTours", () => {
  it("collects all pages up to the reported total", async () => {
    serve({ 0: page(0, 50, 120), 50: page(50, 50, 120), 100: page(100, 20, 120) });
    const { tours, error } = await run();
    expect(error).toBeNull();
    expect(tours).toHaveLength(120);
  });

  it("fails instead of returning a partial list when a page stays empty", async () => {
    // Offset 50 is empty on every attempt (including retries): the old code returned 50 of 120.
    const fetchMock = serve({ 0: page(0, 50, 120), 100: page(100, 20, 120) });
    const { tours, error } = await run();
    expect(tours).toBeNull();
    expect(error).toBeInstanceOf(UpstreamError);
    expect((error as Error).message).toContain("got 50 of 120");
    // First page, plus the empty page and its two retries.
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("accepts a small shortfall from rows the parser skips", async () => {
    // SAC reports 52, but two rows are unparseable and dropped.
    const html = page(0, 50, 52).replace("</table>", "<tr><td>kaputt</td></tr></table>");
    serve({ 0: html });
    const { tours, error } = await run();
    expect(error).toBeNull();
    expect(tours).toHaveLength(50);
  });

  it("recovers when a retry of an empty page succeeds", async () => {
    let attempts = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const offset = Number(new URL(url).searchParams.get("offset") ?? 0);
        if (offset === 0) {
          return new Response(page(0, 50, 80), { status: 200 });
        }
        attempts++;
        return new Response(attempts === 1 ? "<table></table>" : page(50, 30, 80), { status: 200 });
      }),
    );
    const { tours, error } = await run();
    expect(error).toBeNull();
    expect(tours).toHaveLength(80);
  });

  it("retries a request that gets no answer", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    let failures = 2;
    const answer = serve({ 0: page(0, 50, 80), 50: page(50, 30, 80) });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.includes("offset=50") && failures-- > 0) {
          throw new TypeError("fetch failed", { cause: { code: "ECONNRESET" } });
        }
        return answer(url);
      }),
    );
    const { tours, error } = await run();
    expect(error).toBeNull();
    expect(tours).toHaveLength(80);
  });

  it("gives up after two retries and says why there was no answer", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const dropped = vi.fn(async () => {
      throw new TypeError("fetch failed", { cause: { code: "ECONNRESET" } });
    });
    vi.stubGlobal("fetch", dropped);
    expect((await run()).error).toEqual(new UpstreamError("Upstream request failed: ECONNRESET", 502));
    expect(dropped).toHaveBeenCalledTimes(3);

    // Never answers, until the timeout aborts the request.
    const hanging = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener("abort", () => reject(init.signal?.reason as Error));
        }),
    );
    vi.stubGlobal("fetch", hanging);
    expect((await run()).error).toEqual(new UpstreamError("Upstream request failed: no answer within 10 s", 502));
    expect(hanging).toHaveBeenCalledTimes(3);
  });

  it("doesn't retry an HTTP error", async () => {
    const fetchMock = vi.fn(async () => new Response("", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    expect((await run()).error).toEqual(new UpstreamError("Upstream returned 500", 502));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("never fetches when SCRAPE_DISABLED=1", async () => {
    vi.stubEnv("SCRAPE_DISABLED", "1");
    const fetchMock = serve({ 0: page(0, 50, 50) });
    const { error } = await run();
    expect(error).toBeInstanceOf(UpstreamError);
    expect(fetchMock).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });

  it("never fetches with the read-only Redis token, where the result couldn't be stored", async () => {
    redisState.readOnly = true;
    try {
      const fetchMock = serve({ 0: page(0, 50, 50) });
      const { error } = await run();
      expect(error).toBeInstanceOf(UpstreamError);
      expect((error as UpstreamError).httpStatus).toBe(503);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      redisState.readOnly = false;
    }
  });

  it("returns an empty list for a year without tours", async () => {
    serve({});
    const { tours, error } = await run("2030");
    expect(error).toBeNull();
    expect(tours).toEqual([]);
  });
});
