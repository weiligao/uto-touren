/**
 * Per-client rate limiting for public endpoints (MCP and /api/tour-detail), backed by Upstash Redis.
 *
 * Clients are identified by a truncated HMAC-SHA-256 of their IP address, keyed with
 * a server secret, so raw IPs are never stored and the stored keys cannot be reversed
 * by hashing all possible IPs. Counters expire after about two minutes (two windows).
 * With the read-only Redis token (dev server, preview deployments), counters can't be
 * written, so they are kept in memory per server instance instead. Without Redis (local
 * dev) or when Redis fails, requests are allowed through.
 */

import "server-only";
import { RATE_LIMITS } from "@/lib/constants";
import { redis, redisReadOnly } from "@/server/redis";
import { Ratelimit } from "@upstash/ratelimit";
import { createHmac } from "node:crypto";

export type RateLimitKind = keyof typeof RATE_LIMITS;

/** Redis key prefix per limit. Changing one resets that limit's counters. */
const PREFIXES: Record<RateLimitKind, string> = {
  mcp: "ratelimit:mcp",
  mcpDetails: "ratelimit:mcp-details",
  tourDetailApi: "ratelimit:tour-detail",
};

/** The part of Ratelimit that checkRateLimit uses. */
type Limiter = Pick<Ratelimit, "limit">;

const WINDOW_MS = 60_000;
/** Above this many tracked clients, expired counters are dropped before adding one. */
const MAX_MEMORY_KEYS = 10_000;

/**
 * Fixed one-minute window per client, kept in this server instance's memory. Used where
 * Redis is read-only, so previews and the dev server still limit the endpoints that
 * fetch from sac-uto.ch instead of letting every request through.
 */
export function createMemoryLimiter(max: number): Limiter {
  const windows = new Map<string, { count: number; reset: number }>();
  return {
    limit: async (key: string) => {
      const now = Date.now();
      let entry = windows.get(key);
      if (!entry || entry.reset <= now) {
        if (!entry && windows.size >= MAX_MEMORY_KEYS) {
          for (const [k, w] of windows) {
            if (w.reset <= now) {
              windows.delete(k);
            }
          }
        }
        entry = { count: 0, reset: now + WINDOW_MS };
        windows.set(key, entry);
      }
      entry.count += 1;
      return {
        success: entry.count <= max,
        limit: max,
        remaining: Math.max(0, max - entry.count),
        reset: entry.reset,
        pending: Promise.resolve(),
      };
    },
  };
}

function createLimiters(): Record<RateLimitKind, Limiter> | null {
  if (!redis) {
    return null;
  }
  if (redisReadOnly) {
    return {
      mcp: createMemoryLimiter(RATE_LIMITS.mcp),
      mcpDetails: createMemoryLimiter(RATE_LIMITS.mcpDetails),
      tourDetailApi: createMemoryLimiter(RATE_LIMITS.tourDetailApi),
    };
  }
  const client = redis;
  const make = (kind: RateLimitKind) =>
    new Ratelimit({
      redis: client,
      limiter: Ratelimit.slidingWindow(RATE_LIMITS[kind], "1 m"),
      prefix: PREFIXES[kind],
    });
  return { mcp: make("mcp"), mcpDetails: make("mcpDetails"), tourDetailApi: make("tourDetailApi") };
}

const limiters = createLimiters();

/**
 * Secret for keying the IP hash. Reuses the Redis token: it is always set when rate
 * limiting is active and is never exposed to clients.
 */
const HASH_SECRET = process.env.KV_REST_API_TOKEN ?? "local-dev";

/**
 * Hashed client identifier derived from the client IP.
 * On Vercel, x-forwarded-for is set by the platform (client-supplied values are
 * overwritten), so its first entry is the real client IP.
 */
export function clientKey(req: Request | undefined): string {
  const forwarded = req?.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = [forwarded, req?.headers.get("x-real-ip")].find((v) => v) ?? "unknown";
  return createHmac("sha256", HASH_SECRET).update(ip).digest("hex").slice(0, 32);
}

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

/** Count one request against the given limits; fails open if Redis is unavailable. */
export async function checkRateLimit(req: Request | undefined, kinds: RateLimitKind[]): Promise<RateLimitResult> {
  if (!limiters) {
    return { ok: true };
  }
  const key = clientKey(req);
  try {
    const results = await Promise.all(kinds.map((kind) => limiters[kind].limit(key)));
    const blocked = results.filter((r) => !r.success);
    if (blocked.length === 0) {
      return { ok: true };
    }
    const resetAt = Math.max(...blocked.map((r) => r.reset));
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((resetAt - Date.now()) / 1000)) };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("Rate limit check failed:", err instanceof Error ? err.message : err);
    return { ok: true };
  }
}
