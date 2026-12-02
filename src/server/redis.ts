import "server-only";
import { Redis } from "@upstash/redis";

/**
 * Pick the Redis token. Under `next dev`, the read-only token is used whenever it is
 * set, so local development (including coding agents running the dev server) can
 * read the production cache but never write to it. Set REDIS_ALLOW_DEV_WRITES=1 to
 * use the read-write token locally. Production, previews, `next start` and tests
 * always use KV_REST_API_TOKEN.
 */
export function selectRedisToken(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const isDev = env.NODE_ENV === "development";
  const readOnly = env.KV_REST_API_READ_ONLY_TOKEN;
  if (isDev && readOnly && env.REDIS_ALLOW_DEV_WRITES !== "1") {
    return readOnly;
  }
  return env.KV_REST_API_TOKEN;
}

/**
 * Lazily-initialised Upstash Redis client.
 * Returns null when the required env vars are absent (local dev without Redis).
 * Set KV_REST_API_URL and KV_REST_API_TOKEN in your Vercel project
 * (or .env.local) to enable the persistent cache.
 */
function createRedisClient(): Redis | null {
  const url = process.env.KV_REST_API_URL;
  const token = selectRedisToken();
  if (!url || !token) {
    return null;
  }
  return new Redis({ url, token });
}

export const redis = createRedisClient();
