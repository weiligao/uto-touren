import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeUpstash } from "../../e2e/fake-upstash";

vi.mock("@/server/redis", async () => {
  const { Redis } = await import("@upstash/redis");
  return { redis: new Redis({ url: "https://fake-upstash.test", token: "test" }), redisReadOnly: false };
});

import { MAX_FAVORITES } from "@/lib/favorites";
import { createUser, deleteUser, USER_TTL_SECONDS } from "./auth/users";
import { addFavorite, getFavorites, removeFavorite } from "./favorites";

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
    await expect(addFavorite("u1", "20")).resolves.toBe("added");
    await expect(addFavorite("u1", "3")).resolves.toBe("added");
    await expect(addFavorite("u1", "20")).resolves.toBe("added");
    await expect(getFavorites("u1")).resolves.toEqual(["20", "3"]);
    const ttl = fake.handle("/", JSON.stringify(["ttl", "uto-touren:user:u1:favorites"]), false).json as {
      result: number;
    };
    expect(ttl.result).toBe(USER_TTL_SECONDS);

    await removeFavorite("u1", "20");
    await expect(getFavorites("u1")).resolves.toEqual(["3"]);
  });

  it("keeps an account under the limit", async () => {
    fake.handle(
      "/",
      JSON.stringify([
        "sadd",
        "uto-touren:user:u1:favorites",
        ...Array.from({ length: MAX_FAVORITES }, (_, i) => String(i)),
      ]),
      false,
    );
    await expect(addFavorite("u1", "99999")).resolves.toBe("too_many");
    await expect(addFavorite("u1", "5")).resolves.toBe("added");
  });

  it("are deleted with the account", async () => {
    await addFavorite("u1", "1");
    await deleteUser("u1");
    expect(fake.keys()).toEqual([]);
  });
});
