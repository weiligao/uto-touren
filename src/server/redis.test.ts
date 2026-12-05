import { describe, expect, it } from "vitest";
import { selectRedisToken } from "./redis";

const tokens = { KV_REST_API_TOKEN: "write", KV_REST_API_READ_ONLY_TOKEN: "read" };

describe("selectRedisToken", () => {
  it("uses the read-only token under next dev", () => {
    expect(selectRedisToken({ ...tokens, NODE_ENV: "development" })).toBe("read");
  });

  it("uses the read-write token in dev when explicitly allowed", () => {
    expect(selectRedisToken({ ...tokens, NODE_ENV: "development", REDIS_ALLOW_DEV_WRITES: "1" })).toBe("write");
  });

  it("uses the read-write token in production and tests", () => {
    expect(selectRedisToken({ ...tokens, NODE_ENV: "production" })).toBe("write");
    expect(selectRedisToken({ ...tokens, NODE_ENV: "production", VERCEL_ENV: "production" })).toBe("write");
    expect(selectRedisToken({ ...tokens, NODE_ENV: "test" })).toBe("write");
  });

  it("uses the read-only token in Vercel preview deployments", () => {
    expect(selectRedisToken({ ...tokens, NODE_ENV: "production", VERCEL_ENV: "preview" })).toBe("read");
  });

  it("ignores REDIS_ALLOW_DEV_WRITES in preview deployments", () => {
    expect(
      selectRedisToken({ ...tokens, NODE_ENV: "production", VERCEL_ENV: "preview", REDIS_ALLOW_DEV_WRITES: "1" }),
    ).toBe("read");
  });

  it("falls back to the read-write token in previews when no read-only token is set", () => {
    expect(selectRedisToken({ KV_REST_API_TOKEN: "write", NODE_ENV: "production", VERCEL_ENV: "preview" })).toBe(
      "write",
    );
  });

  it("falls back to the read-write token in dev when no read-only token is set", () => {
    expect(selectRedisToken({ KV_REST_API_TOKEN: "write", NODE_ENV: "development" })).toBe("write");
  });
});
