/**
 * Favorite tours, saved in the visitor's account (src/server/favorites.ts). A favorite
 * is SAC's tour number (`touren_nummer` in the tour's detail URL), which stays the
 * same when the tour's other fields change.
 */
import type { Tour } from "@/lib/types";

/**
 * Where v1.28 kept favorites in the browser (localStorage, a JSON array of tour
 * numbers). Read once after signing in, moved into the account, then deleted.
 */
export const LEGACY_FAVORITES_KEY = "favorite-tours";

/** At most this many favorites per account. */
export const MAX_FAVORITES = 1000;

const TOUR_NUMBER = /^\d{1,12}$/;

/** True for a value that can be a favorite: SAC tour numbers are digits only. */
export function isTourNumber(value: unknown): value is string {
  return typeof value === "string" && TOUR_NUMBER.test(value);
}

/** The tour's favorite ID, or null for a tour without a detail page (it can't be a favorite). */
export function favoriteId(tour: Pick<Tour, "detail_url">): string | null {
  if (!tour.detail_url) {
    return null;
  }
  try {
    const id = new URL(tour.detail_url).searchParams.get("touren_nummer");
    return isTourNumber(id) ? id : null;
  } catch {
    return null;
  }
}

/** Read favorites v1.28 stored in the browser. Broken or foreign values count as none. */
export function parseLegacyFavorites(raw: string | null): string[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? [...new Set(parsed.filter(isTourNumber))] : [];
  } catch {
    return [];
  }
}
