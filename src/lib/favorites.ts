/**
 * Favorite tours, stored in the visitor's browser only (localStorage). A favorite is
 * SAC's tour number (`touren_nummer` in the tour's detail URL), which stays the same
 * when the tour's other fields change.
 */
import type { Tour } from "@/lib/types";

/** localStorage key: a JSON array of tour numbers. Named on the privacy page. */
export const FAVORITES_STORAGE_KEY = "favorite-tours";

const TOUR_NUMBER = /^\d+$/;

/** The tour's favorite ID, or null for a tour without a detail page (it can't be a favorite). */
export function favoriteId(tour: Pick<Tour, "detail_url">): string | null {
  if (!tour.detail_url) {
    return null;
  }
  try {
    const id = new URL(tour.detail_url).searchParams.get("touren_nummer");
    return id && TOUR_NUMBER.test(id) ? id : null;
  } catch {
    return null;
  }
}

/** Read stored favorites. Broken or foreign values count as no favorites. */
export function parseFavorites(raw: string | null): Set<string> {
  if (!raw) {
    return new Set();
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return new Set();
    }
    return new Set(parsed.filter((id): id is string => typeof id === "string" && TOUR_NUMBER.test(id)));
  } catch {
    return new Set();
  }
}

export function serializeFavorites(favorites: ReadonlySet<string>): string {
  return JSON.stringify([...favorites]);
}
