import { YEARS } from "@/lib/constants";
import { todayInZurich } from "@/lib/tour-query";

/**
 * Which years of tours the home page needs to load.
 *
 * Upcoming tours can only be in the current or next year, so that is all the
 * default view needs (about 2 of 15 years). Every year is only needed when past
 * tours are shown. Years selected in the URL are loaded too, so a shared link
 * shows its tours without first toggling anything.
 */
export function yearsToLoad(
  { showPastTours, selectedYears }: { showPastTours: boolean; selectedYears: ReadonlySet<string> },
  now: Date = new Date(),
): string[] {
  if (showPastTours) {
    return [...YEARS];
  }
  const currentYear = Number(todayInZurich(now).slice(0, 4));
  const wanted = new Set([String(currentYear), String(currentYear + 1), ...selectedYears]);
  return YEARS.filter((year) => wanted.has(year));
}
