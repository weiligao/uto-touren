/** Small helpers for tour fields: difficulty, event type, duration, leaders and groups. */
import { DIFFICULTY_ORDER } from "@/lib/constants";

const DIFFICULTY_RANK = new Map(DIFFICULTY_ORDER.map((d, i) => [d, i]));

const KURS_RE = /^KS(I{1,3}|IV|V)$/;

/** Returns true if the difficulty value is a Kurs difficulty (KSI, KSII, KSIII, KSIV, KSV). */
export function isKurs(difficulty: string): boolean {
  return KURS_RE.test(difficulty);
}

/** Sort comparator for difficulty filter chips: known values in scale order, unknowns alphabetically at the end. */
export function compareDifficulties(a: string, b: string): number {
  const ra = DIFFICULTY_RANK.get(a) ?? Number.MAX_SAFE_INTEGER;
  const rb = DIFFICULTY_RANK.get(b) ?? Number.MAX_SAFE_INTEGER;
  if (ra !== rb) {
    return ra - rb;
  }
  return a.localeCompare(b);
}

/**
 * Parse duration string like "2 Tage" or "1 Tag" into number of days.
 */
export function parseDuration(duration: string): number {
  const match = duration.match(/(\d+)/);
  return match?.[1] ? parseInt(match[1], 10) : 1;
}

/**
 * Parse a comma-separated leader string into an array of individual leader names.
 * Splits by comma, trims whitespace, and filters out empty entries.
 */
export function parseLeaders(leaderString: string): string[] {
  return leaderString
    .split(",")
    .map((leader) => leader.trim())
    .filter((leader) => leader.length > 0);
}
