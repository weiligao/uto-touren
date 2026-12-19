"use client";

import { favoriteId } from "@/lib/favorites";
import type { Tour } from "@/lib/types";
import { useMessages } from "./LocaleProvider";
import type { NoticeScope } from "./noticeStore";
import { useFavorites } from "./useFavorites";

/** The favorites star; outlined for a tour that isn't a favorite. Hidden from screen readers. */
export function StarIcon({ filled = true, className }: { filled?: boolean; className: string }) {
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
      <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
    </svg>
  );
}

/**
 * Star that adds the tour to the visitor's favorites or removes it again. A toggle
 * button: the name stays the same, aria-pressed tells whether the tour is a favorite.
 * Signed out, a click shows the sign-in notice in `scope` (see noticeStore.ts).
 * Nothing is shown for a tour that can't be a favorite (no detail page).
 */
export function FavoriteButton({
  tour,
  scope = "page",
  className = "",
}: {
  tour: Tour;
  scope?: NoticeScope;
  className?: string;
}) {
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
      onClick={() => toggle(tour, scope)}
      className={`inline-flex shrink-0 items-center justify-center min-h-11 min-w-11 -my-2 rounded cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-glacier-500 ${
        active ? "text-glacier-600" : "text-rock-500 hover:text-rock-700"
      } ${className}`}
    >
      <StarIcon filled={active} className="h-5 w-5" />
    </button>
  );
}
