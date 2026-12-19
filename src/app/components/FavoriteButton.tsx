"use client";

import { favoriteId } from "@/lib/favorites";
import type { Tour } from "@/lib/types";
import { useMessages } from "./LocaleProvider";
import { useFavorites } from "./useFavorites";

/**
 * The favorites star; outlined for a tour that isn't a favorite. `tooltip` shows as the
 * browser's hover tooltip only: the icon stays hidden from screen readers.
 */
export function StarIcon({
  filled = true,
  tooltip,
  className,
}: {
  filled?: boolean;
  tooltip?: string;
  className: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinejoin="round"
    >
      {tooltip && <title>{tooltip}</title>}
      <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
    </svg>
  );
}

/**
 * Star that adds the tour to the visitor's favorites or removes it again. A toggle
 * button: the name stays the same, aria-pressed tells whether the tour is a favorite.
 * Nothing is shown for a tour that can't be a favorite (no detail page).
 */
export function FavoriteButton({ tour, className = "" }: { tour: Tour; className?: string }) {
  const m = useMessages();
  const { isFavorite, toggle } = useFavorites();
  if (favoriteId(tour) === null) {
    return null;
  }
  const active = isFavorite(tour);
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={m.favorites.toggle(tour.title)}
      onClick={() => toggle(tour)}
      className={`inline-flex shrink-0 items-center justify-center min-h-11 min-w-11 -my-2 rounded cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-glacier-500 ${
        active ? "text-glacier-600" : "text-rock-500 hover:text-rock-700"
      } ${className}`}
    >
      {/* Hover only; the info button by the "Nur Favoriten" chip tells everyone else. */}
      <StarIcon filled={active} tooltip={m.favorites.storageNote} className="h-5 w-5" />
    </button>
  );
}
