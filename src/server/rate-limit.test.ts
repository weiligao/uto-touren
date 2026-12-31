import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const limit = vi.hoisted(() => vi.fn());

vi.mock("@/server/redis", () => ({ redis: {} }));
vi.mock("@upstash/ratelimit", () => {
  class Ratelimit {
    static slidingWindow = vi.fn();
    constructor(public opts: { prefix: string }) {}
    limit(key: string) {
      return limit(this.opts.prefix, key);
    }
  }
  return { Ratelimit };
});

import { checkRateLimit, clientKey } from "./rate-limit";

const req = (headers: Record<string, string>) => new Request("https://x.test/api/mcp", { headers });

afterEach(() => {
  vi.restoreAllMocks();
});

beforeEach(() => {
  limit.mockReset();
});

describe("clientKey", () => {
  it("hashes the first x-forwarded-for address and never exposes the raw IP", () => {
    const key = clientKey(req({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }));
    expect(key).toMatch(/^[0-9a-f]{32}$/);
    expect(key).not.toContain("203");
    expect(key).toBe(clientKey(req({ "x-forwarded-for": "203.0.113.7" })));
    expect(key).not.toBe(clientKey(req({ "x-forwarded-for": "203.0.113.8" })));
  });

  it("falls back to x-real-ip", () => {
    expect(clientKey(req({ "x-real-ip": "203.0.113.7" }))).toBe(clientKey(req({ "x-forwarded-for": "203.0.113.7" })));
  });
});

describe("checkRateLimit", () => {
  it("allows requests under the limit", async () => {
    limit.mockResolvedValue({ success: true, reset: 0 });
    await expect(checkRateLimit(req({}), ["mcp"])).resolves.toEqual({ ok: true });
  });

  it("blocks when any requested limit is exceeded and reports retry time", async () => {
    vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    limit.mockImplementation(async (prefix: string) =>
      prefix === "uto-touren:ratelimit:mcp-details"
        ? { success: false, reset: 1_020_500 }
        : { success: true, reset: 0 },
    );
    await expect(checkRateLimit(req({}), ["mcp", "mcpDetails"])).resolves.toEqual({ ok: false, retryAfterSeconds: 21 });
  });

  it("fails open when Redis errors", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    limit.mockRejectedValue(new Error("redis down"));
    await expect(checkRateLimit(req({}), ["mcp"])).resolves.toEqual({ ok: true, failedOpen: true });
  });
});
