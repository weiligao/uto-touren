/**
 * Per-client rate limiting for public endpoints (MCP, /api/tour-detail, sign-in, the account and favorites), backed by Upstash Redis.
 *
 * Clients are identified by a truncated HMAC-SHA-256 of their IP address, keyed with
 * a server secret, so raw IPs are never stored and the stored keys cannot be reversed
 * by hashing all possible IPs. Counters expire after about two minutes (two windows).
 * Without Redis (local dev) or when Redis fails, requests are allowed through; a failure
 * is reported as `failedOpen`, so a caller can refuse what it would otherwise let the
 * limit guard. With the read-only token (dev server, previews behind Vercel
 * Authentication), counters can't be written, so the same applies there.
 */

import "server-only";
import { RATE_LIMITS } from "@/lib/constants";
import { KEY_PREFIX } from "@/server/keys";
import { redis } from "@/server/redis";
import { Ratelimit } from "@upstash/ratelimit";
import { createHmac } from "node:crypto";

export type RateLimitKind = keyof typeof RATE_LIMITS;

/** Redis key prefix per limit. Changing one resets that limit's counters. */
const PREFIXES: Record<RateLimitKind, string> = {
  mcp: `${KEY_PREFIX}ratelimit:mcp`,
  mcpDetails: `${KEY_PREFIX}ratelimit:mcp-details`,
  tourDetailApi: `${KEY_PREFIX}ratelimit:tour-detail`,
  auth: `${KEY_PREFIX}ratelimit:auth`,
  favorites: `${KEY_PREFIX}ratelimit:favorites`,
  session: `${KEY_PREFIX}ratelimit:session`,
};

function createLimiters(): Record<RateLimitKind, Ratelimit> | null {
  if (!redis) {
    return null;
  }
  const client = redis;
  const make = (kind: RateLimitKind) =>
    new Ratelimit({
      redis: client,
      limiter: Ratelimit.slidingWindow(RATE_LIMITS[kind], "1 m"),
      prefix: PREFIXES[kind],
    });
  return {
    mcp: make("mcp"),
    mcpDetails: make("mcpDetails"),
    tourDetailApi: make("tourDetailApi"),
    auth: make("auth"),
    favorites: make("favorites"),
    session: make("session"),
  };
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

export type RateLimitResult = { ok: true; failedOpen?: true } | { ok: false; retryAfterSeconds: number };

/**
 * Count one request against the given limits. Fails open: without Redis it allows the
 * request, and when Redis fails it allows it with `failedOpen: true`.
 */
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
    return { ok: true, failedOpen: true };
  }
}
