import { afterEach, describe, expect, it, vi } from "vitest";
import { selectRedisToken } from "./redis";

const tokens = { KV_REST_API_TOKEN: "write", KV_REST_API_READ_ONLY_TOKEN: "read" };
const readOnly = { token: "read", readOnly: true };
const readWrite = { token: "write", readOnly: false };

describe("selectRedisToken", () => {
  it("uses the read-only token under next dev", () => {
    expect(selectRedisToken({ ...tokens, NODE_ENV: "development" })).toEqual(readOnly);
  });

  it("has no switch that lets next dev write while a read-only token is set", () => {
    expect(selectRedisToken({ ...tokens, NODE_ENV: "development", REDIS_ALLOW_DEV_WRITES: "1" })).toEqual(readOnly);
  });

  it("uses the read-write token in production and tests", () => {
    expect(selectRedisToken({ ...tokens, NODE_ENV: "production" })).toEqual(readWrite);
    expect(selectRedisToken({ ...tokens, NODE_ENV: "production", VERCEL_ENV: "production" })).toEqual(readWrite);
    expect(selectRedisToken({ ...tokens, NODE_ENV: "test" })).toEqual(readWrite);
  });

  it("uses the read-only token in Vercel preview deployments", () => {
    expect(selectRedisToken({ ...tokens, NODE_ENV: "production", VERCEL_ENV: "preview" })).toEqual(readOnly);
  });

  it("falls back to the read-write token when no read-only token is set", () => {
    expect(selectRedisToken({ KV_REST_API_TOKEN: "write", NODE_ENV: "development" })).toEqual(readWrite);
    expect(selectRedisToken({ KV_REST_API_TOKEN: "write", NODE_ENV: "production", VERCEL_ENV: "preview" })).toEqual(
      readWrite,
    );
  });

  it("does not mistake an identical read-write token for the read-only one", () => {
    expect(
      selectRedisToken({ KV_REST_API_TOKEN: "same", KV_REST_API_READ_ONLY_TOKEN: "same", NODE_ENV: "test" }),
    ).toEqual({ token: "same", readOnly: false });
  });
});

describe("redisReadOnly", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  async function load(env: Record<string, string | undefined>) {
    vi.resetModules();
    for (const [key, value] of Object.entries(env)) {
      vi.stubEnv(key, value);
    }
    return import("./redis");
  }

  const url = { KV_REST_API_URL: "https://example.upstash.io" };

  it("is true in a preview deployment with the read-only token", async () => {
    const mod = await load({ ...url, ...tokens, VERCEL_ENV: "preview" });
    expect(mod.redis).not.toBeNull();
    expect(mod.redisReadOnly).toBe(true);
  });

  it("is false in production", async () => {
    const mod = await load({ ...url, ...tokens, VERCEL_ENV: "production" });
    expect(mod.redisReadOnly).toBe(false);
  });

  it("is false without Redis", async () => {
    const mod = await load({ KV_REST_API_URL: undefined, ...tokens, VERCEL_ENV: "preview" });
    expect(mod.redis).toBeNull();
    expect(mod.redisReadOnly).toBe(false);
  });
});
