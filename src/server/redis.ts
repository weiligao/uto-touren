import "server-only";
import { Redis } from "@upstash/redis";

/**
 * Pick the Redis token. Under `next dev` and in Vercel preview deployments, the
 * read-only token is used whenever it is set, so local development (including coding
 * agents running the dev server) and PR previews can read the production cache but
 * never write to it. Production, `next start` and tests use KV_REST_API_TOKEN, and so
 * does `next dev` when no read-only token is set: writing locally means deliberately
 * putting the read-write token in place of the read-only one (see CONTRIBUTING.md).
 */
export function selectRedisToken(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const readOnly = env.KV_REST_API_READ_ONLY_TOKEN;
  const readOnlyEnv = env.NODE_ENV === "development" || env.VERCEL_ENV === "preview";
  if (readOnlyEnv && readOnly) {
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
