/** Shared styles and helpers for the filter chips in the results header. */

export const chipBase =
  "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-0";
export const chipActive = "border-blue-600 bg-blue-600 text-white";
export const chipInactive = "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50";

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
