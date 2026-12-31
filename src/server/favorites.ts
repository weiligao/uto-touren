import "server-only";
import { MAX_FAVORITES } from "@/lib/favorites";
import { favoritesKey } from "@/server/auth/keys";
import { db, USER_TTL_SECONDS } from "@/server/auth/users";

/**
 * Favorites of an account: a Redis set of SAC tour numbers, deleted with the account
 * and expiring with it (src/server/auth/users.ts).
 */

export async function getFavorites(userId: string): Promise<string[]> {
  // The client parses members that look like JSON, so tour numbers come back as numbers.
  const members = await db().smembers<(string | number)[]>(favoritesKey(userId));
  return members.map(String).sort();
}

/** Add a favorite; refused when the account already has MAX_FAVORITES. */
export async function addFavorite(userId: string, tourNumber: string): Promise<"added" | "too_many"> {
  const current = await getFavorites(userId);
  if (current.includes(tourNumber)) {
    return "added";
  }
  if (current.length >= MAX_FAVORITES) {
    return "too_many";
  }
  const p = db().pipeline();
  p.sadd(favoritesKey(userId), tourNumber);
  p.expire(favoritesKey(userId), USER_TTL_SECONDS);
  await p.exec();
  return "added";
}

export async function removeFavorite(userId: string, tourNumber: string): Promise<void> {
  await db().srem(favoritesKey(userId), tourNumber);
}
