/** Shared styles and helpers for the filter chips in the results header. */

/**
 * On phones at least 32px high and wide, for a thumb; from `sm` up 26px high and as wide
 * as the text. The rows scroll sideways on phones, so long chips must not shrink to fit.
 */
export const chipBase =
  "inline-flex max-sm:min-h-8 max-sm:min-w-8 max-sm:shrink-0 items-center justify-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-glacier-500 focus:ring-offset-0";
export const chipActive = "border-accent bg-accent text-white";
export const chipInactive = "border-rock-200 bg-surface text-rock-700 hover:border-rock-300 hover:bg-rock-50";

/** Toggle an item in a Set, returning a new Set. Treats undefined as an empty Set. */
export function toggleSet<T>(set: Set<T> | undefined, item: T): Set<T> {
  const next = new Set(set);
  if (next.has(item)) {
    next.delete(item);
  } else {
    next.add(item);
  }
  return next;
}
