import "server-only";
import { isTourNumber, MAX_FAVORITES } from "@/lib/favorites";
import { db, favoritesKey, USER_TTL_SECONDS } from "@/server/auth/users";

/**
 * Favorites of an account: a Redis set of SAC tour numbers, deleted with the account
 * and expiring with it (src/server/auth/users.ts).
 */

export async function getFavorites(userId: string): Promise<string[]> {
  // The client parses members that look like JSON, so tour numbers come back as numbers.
  const members = await db().smembers<(string | number)[]>(favoritesKey(userId));
  return members.map(String).sort();
}

export type AddResult = { ok: true; favorites: string[] } | { ok: false; error: "invalid" | "too_many" };

/** Add tour numbers; refused whole if any isn't one, or the account would go over the limit. */
export async function addFavorites(userId: string, tourNumbers: readonly string[]): Promise<AddResult> {
  if (tourNumbers.length === 0 || !tourNumbers.every(isTourNumber)) {
    return { ok: false, error: "invalid" };
  }
  const current = new Set(await getFavorites(userId));
  const added = tourNumbers.filter((id) => !current.has(id));
  if (current.size + new Set(added).size > MAX_FAVORITES) {
    return { ok: false, error: "too_many" };
  }
  if (added.length > 0) {
    const p = db().pipeline();
    p.sadd(favoritesKey(userId), ...(added as [string, ...string[]]));
    p.expire(favoritesKey(userId), USER_TTL_SECONDS);
    await p.exec();
  }
  return { ok: true, favorites: [...new Set([...current, ...added])].sort() };
}

export async function removeFavorite(userId: string, tourNumber: string): Promise<void> {
  await db().srem(favoritesKey(userId), tourNumber);
}
