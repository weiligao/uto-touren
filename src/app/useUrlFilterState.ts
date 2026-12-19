import type { SelectedFilters } from "@/app/components/useFilterState";
import { type FilterValues, type ViewMode, parseFilters, serializeFilters } from "@/lib/filter-url";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

export interface UrlFilterState {
  /** Filter values with setters, in the shape the filter components expect. */
  selectedFilters: SelectedFilters;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
}

/**
 * Filter and view state, initialized from the URL and written back to it on every
 * change (without navigation), so the address bar is always a shareable link.
 * See src/lib/filter-url.ts for the URL format.
 */
export function useUrlFilterState(): UrlFilterState {
  const searchParams = useSearchParams();
  const [values, setValues] = useState<FilterValues>(() => parseFilters(searchParams));

  // Setters never change identity, so components and memos depending on them stay stable.
  const setters = useMemo(() => {
    const setter =
      <K extends keyof FilterValues>(key: K) =>
      (value: FilterValues[K]) =>
        setValues((prev) => ({ ...prev, [key]: value }));
    return {
      setSelectedYears: setter("years"),
      setSelectedTourTypes: setter("tourTypes"),
      setSelectedStatuses: setter("statuses"),
      setSelectedWeekdays: setter("weekdays"),
      setSelectedDurations: setter("durations"),
      setSelectedDifficulties: setter("difficulties"),
      setSelectedEventTypes: setter("eventTypes"),
      setSelectedGroups: setter("groups"),
      setSelectedLeaders: setter("leaders"),
      setSelectedTitles: setter("titles"),
      setShowPastTours: setter("showPastTours"),
      setFavoritesOnly: setter("favoritesOnly"),
    };
  }, []);
  const setViewMode = useMemo(() => (view: ViewMode) => setValues((prev) => ({ ...prev, view })), []);

  // Depends on each filter field, not on `values` as a whole: `values` also holds the
  // view, and switching between table and calendar must not hand out a new object,
  // which would make HomeClient filter the tours and rebuild the options again.
  const selectedFilters = useMemo<SelectedFilters>(
    () => ({
      selectedYears: values.years,
      selectedTourTypes: values.tourTypes,
      selectedStatuses: values.statuses,
      selectedWeekdays: values.weekdays,
      selectedDurations: values.durations,
      selectedDifficulties: values.difficulties,
      selectedEventTypes: values.eventTypes,
      selectedGroups: values.groups,
      selectedLeaders: values.leaders,
      selectedTitles: values.titles,
      showPastTours: values.showPastTours,
      favoritesOnly: values.favoritesOnly,
      ...setters,
    }),
    [
      values.years,
      values.tourTypes,
      values.statuses,
      values.weekdays,
      values.durations,
      values.difficulties,
      values.eventTypes,
      values.groups,
      values.leaders,
      values.titles,
      values.showPastTours,
      values.favoritesOnly,
      setters,
    ],
  );

  useEffect(() => {
    window.history.replaceState(null, "", `?${serializeFilters(values).toString()}`);
  }, [values]);

  return { selectedFilters, viewMode: values.view, setViewMode };
}
