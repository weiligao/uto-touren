import { json } from "@/server/auth/http";
import { getSessionUser } from "@/server/auth/session";
import { getFavorites } from "@/server/favorites";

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
