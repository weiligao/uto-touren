/**
 * Swiss trail markings for the SAC hiking scale (T1–T6): T1 is a yellow-marked
 * Wanderweg, T2–T3 a white-red-white Bergwanderweg, T4–T6 a white-blue-white
 * Alpinwanderweg. Other scales have no trail marking. Display names are in the UI
 * dictionaries (src/lib/i18n).
 */
export type TrailMarking = "hiking_trail" | "mountain_hiking_trail" | "alpine_hiking_trail";

/** The trail marking for a difficulty value, or null if it isn't on the hiking scale. */
export function trailMarking(difficulty: string): TrailMarking | null {
  // Also accepts a trailing + or - (e.g. "T3+"), which the scale's grades sometimes carry.
  const match = /^T([1-6])[+-]?$/.exec(difficulty.trim());
  if (!match) {
    return null;
  }
  const grade = Number(match[1]);
  if (grade === 1) {
    return "hiking_trail";
  }
  return grade <= 3 ? "mountain_hiking_trail" : "alpine_hiking_trail";
}
