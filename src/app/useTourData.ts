import { withCurrentIsPast } from "@/lib/tour-query";
import type { Tour } from "@/lib/types";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export interface TourData {
  /** Tours of every year loaded so far, plus server-rendered tours of years not yet loaded. */
  tours: Tour[];
  /** True while nothing can be shown yet because the needed years are still loading. */
  loading: boolean;
  /** True while some needed years are still loading but other tours are already shown. */
  loadingMore: boolean;
  /** Years whose request failed; their tours are missing until `retry` succeeds. */
  failedYears: string[];
  /** Try the failed years again. */
  retry: () => void;
}

async function fetchYear(year: string): Promise<Tour[]> {
  const response = await fetch(`/api/scrape?year=${year}`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const body = (await response.json()) as { tours: Tour[] };
  return body.tours;
}

/**
 * Load tours per year from /api/scrape, only for the years asked for, keeping every
 * year once loaded. Years load independently: one failing year doesn't hide the
 * others. Until a year has loaded, the matching server-rendered `initialTours` are
 * shown instead, so the first render isn't empty.
 *
 * Pass a memoized `years` array; a new array each render re-runs the effect.
 */
export function useTourData(years: readonly string[], initialTours: Tour[]): TourData {
  const [toursByYear, setToursByYear] = useState<Record<string, Tour[]>>({});
  const [failedYears, setFailedYears] = useState<string[]>([]);
  const inFlight = useRef(new Set<string>());
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    for (const year of years) {
      if (year in toursByYear || failedYears.includes(year) || inFlight.current.has(year)) {
        continue;
      }
      inFlight.current.add(year);
      fetchYear(year)
        .then((tours) => {
          if (mounted.current) {
            setToursByYear((prev) => ({ ...prev, [year]: tours }));
          }
        })
        .catch(() => {
          if (mounted.current) {
            setFailedYears((prev) => (prev.includes(year) ? prev : [...prev, year]));
          }
        })
        .finally(() => {
          inFlight.current.delete(year);
        });
    }
  }, [years, toursByYear, failedYears]);

  const retry = useCallback(() => {
    setFailedYears([]);
  }, []);

  const tours = useMemo(() => {
    const loaded = Object.values(toursByYear).flat();
    const fallback = initialTours.filter((tour) => !(tour.start_date.slice(0, 4) in toursByYear));
    // The stored isPast flag can be a day old; recalculate it for today.
    return withCurrentIsPast(fallback.length > 0 ? [...fallback, ...loaded] : loaded);
  }, [toursByYear, initialTours]);

  const pending = years.some((year) => !(year in toursByYear) && !failedYears.includes(year));

  return {
    tours,
    loading: pending && tours.length === 0,
    loadingMore: pending && tours.length > 0,
    failedYears: years.filter((year) => failedYears.includes(year)),
    retry,
  };
}
