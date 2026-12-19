import { isTourNumber } from "@/lib/favorites";
import { guardAuthRequest, json } from "@/server/auth/http";
import { getSessionUser } from "@/server/auth/session";
import { addFavorites, removeFavorite } from "@/server/favorites";

type Params = { params: Promise<{ tourNumber: string }> };

/** The signed-in account and a valid tour number, or the response to send instead. */
async function prepare(request: Request, params: Params["params"]) {
  const blocked = await guardAuthRequest(request, { limit: "favorites" });
  if (blocked) {
    return { response: blocked };
  }
  const userId = await getSessionUser(request);
  if (!userId) {
    return { response: json({ error: "Not signed in" }, 401) };
  }
  const { tourNumber } = await params;
  return isTourNumber(tourNumber) ? { userId, tourNumber } : { response: json({ error: "invalid" }, 400) };
}

/**
 * PUT /api/favorites/:tourNumber
 *
 * Marks a tour as a favorite of the signed-in account.
 *
 * @success 200 - { ok: true }
 * @error 400 - Not a tour number
 * @error 401 - Not signed in
 * @error 403 - Not sent from this site
 * @error 409 - The account already has MAX_FAVORITES favorites
 * @error 429 - Rate limit exceeded
 */
export async function PUT(request: Request, { params }: Params) {
  const prepared = await prepare(request, params);
  if ("response" in prepared) {
    return prepared.response;
  }
  const result = await addFavorites(prepared.userId, [prepared.tourNumber]);
  return result.ok ? json({ ok: true }) : json({ error: result.error }, 409);
}

/**
 * DELETE /api/favorites/:tourNumber
 *
 * Removes a tour from the signed-in account's favorites.
 *
 * @success 200 - { ok: true }
 * @error 400 - Not a tour number
 * @error 401 - Not signed in
 * @error 403 - Not sent from this site
 * @error 429 - Rate limit exceeded
 */
export async function DELETE(request: Request, { params }: Params) {
  const prepared = await prepare(request, params);
  if ("response" in prepared) {
    return prepared.response;
  }
  await removeFavorite(prepared.userId, prepared.tourNumber);
  return json({ ok: true });
}
