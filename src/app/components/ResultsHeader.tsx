"use client";

import { useMessages } from "@/app/components/LocaleProvider";
import { StatusMark } from "@/app/components/StatusMark";
import type { ReactNode } from "react";
import { memo, useId, useState } from "react";
import { StarIcon } from "./FavoriteButton";
import { chipActive, chipBase, chipInactive, toggleSet } from "./filters/chips";
import { FilterRow } from "./filters/FilterRow";
import { SearchableFilterRow } from "./filters/SearchableFilterRow";
import type { FilterState } from "./useFilterState";

/**
 * One row of toggle chips for a filter dimension, hidden when there is nothing to
 * choose between (fewer than two options).
 */
function ChipFilterRow<T extends string | number>({
  label,
  resetLabel,
  options,
  selected,
  onChange,
  renderChip,
  ariaLabel,
}: {
  label: string;
  resetLabel: string;
  options: readonly T[];
  selected: Set<T>;
  onChange: (next: Set<T>) => void;
  /** Visible chip content. */
  renderChip: (option: T, active: boolean) => ReactNode;
  /**
   * Accessible name, only where the visible text needs more (it must start with or
   * contain the visible text, WCAG 2.5.3). Defaults to the visible text.
   */
  ariaLabel?: (option: T) => string | undefined;
}) {
  const labelId = useId();
  if (options.length < 2) {
    return null;
  }
  return (
    <FilterRow
      labelId={labelId}
      label={label}
      hasActive={selected.size > 0}
      onReset={() => onChange(new Set())}
      resetLabel={resetLabel}
    >
      {options.map((option) => {
        const active = selected.has(option);
        return (
          <button
            key={option === "" ? "__empty__" : option}
            type="button"
            aria-pressed={active}
            aria-label={ariaLabel?.(option)}
            onClick={() => onChange(toggleSet(selected, option))}
            className={`${chipBase} ${active ? chipActive : chipInactive}`}
          >
            {renderChip(option, active)}
          </button>
        );
      })}
    </FilterRow>
  );
}

/** Empty values (e.g. a tour without difficulty) show as a dash, announced as "unknown". */
const orDash = (value: string) => value || "—";

/**
 * Title bar with the result count, and the filter panel for every filter dimension.
 * Rendered once above both views, so its open/closed state survives switching views.
 */
export const ResultsHeader = memo(function ResultsHeader({
  filters,
  totalCount,
  visibleCount,
  favoriteCount,
  loadingMore = false,
}: {
  filters: FilterState;
  totalCount: number;
  visibleCount: number;
  /** Favorites among the tours that can be shown, for the "favorites only" chip. */
  favoriteCount: number;
  /** More years are loading while some tours are already shown (e.g. after "Vergangene Touren anzeigen"). */
  loadingMore?: boolean;
}) {
  const activeFilterCount =
    filters.selectedYears.size +
    filters.selectedTourTypes.size +
    filters.selectedStatuses.size +
    filters.selectedWeekdays.size +
    filters.selectedDurations.size +
    filters.selectedDifficulties.size +
    filters.selectedEventTypes.size +
    filters.selectedGroups.size +
    filters.selectedLeaders.size +
    filters.selectedTitles.size +
    (filters.favoritesOnly ? 1 : 0);
  const advancedActiveCount =
    (filters.showPastTours ? 1 : 0) +
    filters.selectedYears.size +
    filters.selectedGroups.size +
    filters.selectedDurations.size +
    filters.selectedDifficulties.size +
    filters.selectedLeaders.size +
    filters.selectedTitles.size;
  const [filtersOpen, setFiltersOpen] = useState(true);
  // Open initially when a shared link already sets an advanced filter.
  const [advancedOpen, setAdvancedOpen] = useState(advancedActiveCount > 0);
  const filterPanelId = useId();
  const leaderLabelId = useId();
  const titleLabelId = useId();
  const favoritesLabelId = useId();
  const favoritesInfoId = useId();
  const [favoritesInfoOpen, setFavoritesInfoOpen] = useState(false);
  const m = useMessages();
  const unknownIfEmpty = (value: string) => (value ? undefined : m.common.unknown);
  const weekdayByKey = new Map(m.data.weekdays.map((d) => [d.key, d]));

  return (
    <div className="border-b border-rock-200">
      {/* Header bar */}
      <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <h2 className="text-lg font-semibold text-rock-800">{m.results.heading}</h2>
        <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-12">
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls={filterPanelId}
            onClick={() => setFiltersOpen((v) => !v)}
            className="flex items-center gap-1.5 text-sm text-rock-500 hover:text-rock-700 cursor-pointer"
          >
            <svg
              aria-hidden="true"
              className={`h-4 w-4 transition-transform ${filtersOpen ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
            <span>{m.results.filterToggle}</span>
            {activeFilterCount > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-accent text-white text-[10px] font-bold leading-none"
                >
                  {activeFilterCount}
                </span>
                <span className="sr-only">{m.results.activeCount(activeFilterCount)}</span>
              </>
            )}
          </button>
          <div className="flex items-center gap-3">
            {/* Visible hint only; HomeClient's live region announces the loading. The count
                still grows while the remaining years arrive. */}
            {loadingMore && (
              <span
                aria-hidden="true"
                data-testid="loading-more"
                className="inline-flex items-center gap-1.5 text-xs text-rock-500"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-glacier-500 animate-pulse" />
                <span className="hidden sm:inline">{m.results.loadingMoreYears}</span>
                <span className="sm:hidden">{m.results.loadingShort}</span>
              </span>
            )}
            <span
              aria-live="polite"
              title={m.results.shownLong(visibleCount, totalCount)}
              className="text-sm text-rock-500 tabular-nums"
            >
              <span aria-hidden="true" className="sm:hidden">
                {m.results.shownShort(visibleCount, totalCount)}
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                {m.results.shownLong(visibleCount, totalCount)}
              </span>
              <span className="sr-only">{m.results.shownLong(visibleCount, totalCount)}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Filter panel */}
      <div
        id={filterPanelId}
        hidden={!filtersOpen}
        aria-hidden={!filtersOpen}
        className="border-t border-rock-100 bg-rock-50/60 px-6 py-4 flex flex-col gap-4"
      >
        {/* Always shown, even without favorites, so the feature can be found. */}
        <div>
          <FilterRow
            labelId={favoritesLabelId}
            label={m.favorites.filterLabel}
            hasActive={filters.favoritesOnly}
            onReset={() => filters.setFavoritesOnly(false)}
            resetLabel={m.favorites.filterReset}
          >
            <button
              type="button"
              aria-pressed={filters.favoritesOnly}
              onClick={() => filters.setFavoritesOnly(!filters.favoritesOnly)}
              className={`${chipBase} ${filters.favoritesOnly ? chipActive : chipInactive}`}
            >
              <StarIcon className="h-3 w-3" />
              {m.favorites.onlyFavorites(favoriteCount)}
            </button>
            {/* A toggletip: opened by click, tap or keyboard, so it works without hover. */}
            <button
              type="button"
              aria-label={m.favorites.storageInfo}
              aria-expanded={favoritesInfoOpen}
              aria-controls={favoritesInfoId}
              onClick={() => setFavoritesInfoOpen((open) => !open)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setFavoritesInfoOpen(false);
                }
              }}
              className="inline-flex shrink-0 items-center justify-center h-6 w-6 rounded-full text-rock-500 hover:text-rock-700 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-glacier-500"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <circle cx="12" cy="12" r="9" />
                <path strokeLinecap="round" d="M12 11v5M12 8h.01" />
              </svg>
            </button>
          </FilterRow>
          {/* A live region that is always in the page and gets the note only while open,
              so screen readers read the note out when the button opens it. */}
          <div id={favoritesInfoId} role="status">
            {favoritesInfoOpen && (
              <p className="mt-1.5 ml-1 sm:ml-[150px] max-w-md rounded-md border border-rock-200 bg-surface px-3 py-2 text-xs text-rock-700">
                {m.favorites.storageNote}
              </p>
            )}
          </div>
        </div>

        <ChipFilterRow
          label={m.filters.status.label}
          resetLabel={m.filters.status.reset}
          options={filters.statuses}
          selected={filters.selectedStatuses}
          onChange={filters.setSelectedStatuses}
          ariaLabel={(s) => m.data.statusSpoken[s]}
          renderChip={(s, active) => (
            <>
              <StatusMark status={s} inverted={active} className="h-2 w-2" />
              {m.data.status[s]}
            </>
          )}
        />

        <ChipFilterRow
          label={m.filters.type.label}
          resetLabel={m.filters.type.reset}
          options={filters.tourTypes}
          selected={filters.selectedTourTypes}
          onChange={filters.setSelectedTourTypes}
          renderChip={(tt) => m.data.tourType(tt)}
        />

        <ChipFilterRow
          label={m.filters.eventType.label}
          resetLabel={m.filters.eventType.reset}
          options={filters.eventTypes}
          selected={filters.selectedEventTypes}
          onChange={filters.setSelectedEventTypes}
          renderChip={(et) => m.data.eventType(et)}
        />

        <ChipFilterRow
          label={m.filters.weekday.label}
          resetLabel={m.filters.weekday.reset}
          options={m.data.weekdays.map((d) => d.key)}
          selected={filters.selectedWeekdays}
          onChange={filters.setSelectedWeekdays}
          renderChip={(key) => weekdayByKey.get(key)?.short}
          // Visible text first (WCAG 2.5.3 label in name), full day for screen readers.
          ariaLabel={(key) => {
            const day = weekdayByKey.get(key);
            return day ? `${day.short} (${day.long})` : String(key);
          }}
        />

        <div className="border-t border-rock-100 pt-4">
          <button
            type="button"
            aria-expanded={advancedOpen}
            onClick={() => setAdvancedOpen((v) => !v)}
            className="inline-flex items-center gap-2 text-sm font-medium text-rock-700 hover:text-rock-900"
          >
            <span>{m.results.advanced}</span>
            <svg
              aria-hidden="true"
              className={`h-4 w-4 transition-transform ${advancedOpen ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
            {advancedActiveCount > 0 && (
              <span
                className="inline-flex items-center justify-center h-5 min-w-5 rounded-full bg-accent px-2 text-[11px] font-bold leading-none text-white"
                aria-label={m.results.advancedActive(advancedActiveCount)}
              >
                {advancedActiveCount}
              </span>
            )}
          </button>

          <div hidden={!advancedOpen} aria-hidden={!advancedOpen} className="mt-4 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              {/* An on/off switch named by its visible text (WCAG 2.5.3). */}
              <button
                type="button"
                role="switch"
                aria-checked={filters.showPastTours}
                onClick={() => filters.setShowPastTours(!filters.showPastTours)}
                className="inline-flex items-center gap-2 rounded-full text-sm text-rock-700 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-glacier-500 focus-visible:ring-offset-2"
              >
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${filters.showPastTours ? "bg-accent" : "bg-rock-300"}`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${filters.showPastTours ? "translate-x-5" : "translate-x-0"}`}
                  />
                </span>
                <span>{m.results.showPast}</span>
              </button>
            </div>

            <ChipFilterRow
              label={m.filters.year.label}
              resetLabel={m.filters.year.reset}
              options={filters.years}
              selected={filters.selectedYears}
              onChange={filters.setSelectedYears}
              renderChip={(y) => y}
            />

            <ChipFilterRow
              label={m.filters.group.label}
              resetLabel={m.filters.group.reset}
              options={filters.groups}
              selected={filters.selectedGroups}
              onChange={filters.setSelectedGroups}
              renderChip={(g) => (g ? m.data.group(g) : orDash(g))}
              ariaLabel={unknownIfEmpty}
            />

            <ChipFilterRow
              label={m.filters.duration.label}
              resetLabel={m.filters.duration.reset}
              options={filters.durations}
              selected={filters.selectedDurations}
              onChange={filters.setSelectedDurations}
              renderChip={(d) => d}
              ariaLabel={m.data.duration}
            />

            <ChipFilterRow
              label={m.filters.difficulty.label}
              resetLabel={m.filters.difficulty.reset}
              options={filters.difficulties}
              selected={filters.selectedDifficulties}
              onChange={filters.setSelectedDifficulties}
              renderChip={orDash}
              ariaLabel={unknownIfEmpty}
            />

            {filters.leaders.length > 1 && (
              <SearchableFilterRow
                labelId={leaderLabelId}
                label={m.filters.leader.label}
                placeholder={m.filters.leader.placeholder}
                items={filters.leaders}
                selected={filters.selectedLeaders}
                onItemsChange={filters.setSelectedLeaders}
                notFoundMessage={m.filters.leader.notFound}
                resetLabel={m.filters.leader.reset}
              />
            )}

            {filters.titles.length > 1 && (
              <SearchableFilterRow
                labelId={titleLabelId}
                label={m.filters.title.label}
                placeholder={m.filters.title.placeholder}
                items={filters.titles}
                selected={filters.selectedTitles}
                onItemsChange={filters.setSelectedTitles}
                notFoundMessage={m.filters.title.notFound}
                resetLabel={m.filters.title.reset}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
