import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeUpstash } from "../../e2e/fake-upstash";

vi.mock("@/server/redis", async () => {
  const { Redis } = await import("@upstash/redis");
  return { redis: new Redis({ url: "https://fake-upstash.test", token: "test" }), redisReadOnly: false };
});

import { MAX_FAVORITES } from "@/lib/favorites";
import { createUser, deleteUser, USER_TTL_SECONDS } from "./auth/users";
import { addFavorites, getFavorites, removeFavorite } from "./favorites";

let fake: ReturnType<typeof createFakeUpstash>;

beforeEach(async () => {
  fake = createFakeUpstash();
  vi.stubGlobal("fetch", fake.fetch);
  await createUser("u1");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("favorites", () => {
  it("adds, lists and removes tour numbers, expiring with the account", async () => {
    await expect(addFavorites("u1", ["20", "3", "20"])).resolves.toEqual({ ok: true, favorites: ["20", "3"] });
    await expect(addFavorites("u1", ["3"])).resolves.toEqual({ ok: true, favorites: ["20", "3"] });
    const ttl = fake.handle("/", JSON.stringify(["ttl", "user:u1:favorites"]), false).json as { result: number };
    expect(ttl.result).toBe(USER_TTL_SECONDS);

    await removeFavorite("u1", "20");
    await expect(getFavorites("u1")).resolves.toEqual(["3"]);
  });

  it("refuses anything that isn't a tour number, adding none of the list", async () => {
    await expect(addFavorites("u1", ["1", "abc"])).resolves.toEqual({ ok: false, error: "invalid" });
    await expect(addFavorites("u1", [])).resolves.toEqual({ ok: false, error: "invalid" });
    await expect(getFavorites("u1")).resolves.toEqual([]);
  });

  it("keeps an account under the limit", async () => {
    const many = Array.from({ length: MAX_FAVORITES }, (_, i) => String(i));
    await expect(addFavorites("u1", many)).resolves.toMatchObject({ ok: true });
    await expect(addFavorites("u1", ["99999"])).resolves.toEqual({ ok: false, error: "too_many" });
    await expect(addFavorites("u1", ["5"])).resolves.toMatchObject({ ok: true });
  });

  it("are deleted with the account", async () => {
    await addFavorites("u1", ["1"]);
    await deleteUser("u1");
    expect(fake.keys()).toEqual([]);
  });
});
