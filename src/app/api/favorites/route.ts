import { MAX_FAVORITES } from "@/lib/favorites";
import { guardAuthRequest, json } from "@/server/auth/http";
import { getSessionUser } from "@/server/auth/session";
import { addFavorites, getFavorites } from "@/server/favorites";

/**
 * GET /api/favorites
 *
 * The signed-in account's favorites, as SAC tour numbers.
 *
 * @success 200 - { favorites: string[] }
 * @error 401 - Not signed in
 */
export async function GET(request: Request) {
  const userId = await getSessionUser(request);
  return userId ? json({ favorites: await getFavorites(userId) }) : json({ error: "Not signed in" }, 401);
}

/**
 * POST /api/favorites
 *
 * Body: { tourNumbers: string[] }. Adds several favorites at once: used once after
 * signing in, to move the favorites v1.28 kept in the browser into the account.
 *
 * @success 200 - { favorites: string[] } (all of the account's favorites)
 * @error 400 - Not a list of tour numbers
 * @error 401 - Not signed in
 * @error 403 - Not sent from this site
 * @error 409 - The account would have more than MAX_FAVORITES
 * @error 429 - Rate limit exceeded
 */
export async function POST(request: Request) {
  const blocked = await guardAuthRequest(request, { limit: "favorites" });
  if (blocked) {
    return blocked;
  }
  const userId = await getSessionUser(request);
  if (!userId) {
    return json({ error: "Not signed in" }, 401);
  }
  const body = (await request.json().catch(() => null)) as { tourNumbers?: unknown } | null;
  const tourNumbers = body?.tourNumbers;
  if (!Array.isArray(tourNumbers) || tourNumbers.length > MAX_FAVORITES) {
    return json({ error: "invalid" }, 400);
  }
  const result = await addFavorites(userId, tourNumbers as string[]);
  if (!result.ok) {
    return json({ error: result.error }, result.error === "too_many" ? 409 : 400);
  }
  return json({ favorites: result.favorites });
}
