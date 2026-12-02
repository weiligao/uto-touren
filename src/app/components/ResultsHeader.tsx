"use client";

import { STATUS_ARIA_LABELS, STATUS_COLORS, STATUS_LABELS, TOUR_TYPES } from "@/lib/constants";
import { formatDuration } from "@/lib/utils";
import type { ReactNode } from "react";
import { memo, useId, useState } from "react";
import { chipActive, chipBase, chipInactive, toggleSet } from "./filters/chips";
import { FilterRow } from "./filters/FilterRow";
import { SearchableFilterRow } from "./filters/SearchableFilterRow";
import type { FilterState } from "./useFilterState";

const TOUR_TYPE_LABEL = new Map<string, string>(TOUR_TYPES.map((t) => [t.value, t.label]));

const WEEKDAYS: { key: number; label: string; fullName: string }[] = [
  { key: 1, label: "Mo", fullName: "Montag" },
  { key: 2, label: "Di", fullName: "Dienstag" },
  { key: 3, label: "Mi", fullName: "Mittwoch" },
  { key: 4, label: "Do", fullName: "Donnerstag" },
  { key: 5, label: "Fr", fullName: "Freitag" },
  { key: 6, label: "Sa", fullName: "Samstag" },
  { key: 0, label: "So", fullName: "Sonntag" },
];
const WEEKDAY_KEYS = WEEKDAYS.map((d) => d.key);
const WEEKDAY_BY_KEY = new Map(WEEKDAYS.map((d) => [d.key, d]));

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

/** Empty values (e.g. a tour without difficulty) show as a dash, announced as "Unbekannt". */
const orDash = (value: string) => value || "—";
const unknownIfEmpty = (value: string) => (value ? undefined : "Unbekannt");

/**
 * Title bar with the result count, and the filter panel for every filter dimension.
 * Rendered once above both views, so its open/closed state survives switching views.
 */
export const ResultsHeader = memo(function ResultsHeader({
  filters,
  totalCount,
  visibleCount,
  loadingMore = false,
}: {
  filters: FilterState;
  totalCount: number;
  visibleCount: number;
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
    filters.selectedTitles.size;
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

  return (
    <div className="border-b border-gray-200">
      {/* Header bar */}
      <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <h2 className="text-lg font-semibold text-gray-800">Touren</h2>
        <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-12">
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls={filterPanelId}
            onClick={() => setFiltersOpen((v) => !v)}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 cursor-pointer"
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
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-blue-600 text-white text-[10px] font-bold leading-none"
                >
                  {activeFilterCount}
                </span>
                <span className="sr-only">({activeFilterCount} aktiv)</span>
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
                className="inline-flex items-center gap-1.5 text-xs text-gray-500"
              >
                <span className="h-2 w-2 shrink-0 rounded-full bg-blue-500 animate-pulse" />
                <span className="hidden sm:inline">Weitere Jahre werden geladen…</span>
                <span className="sm:hidden">Lädt…</span>
              </span>
            )}
            <span
              aria-live="polite"
              title={`${visibleCount} von ${totalCount} Touren angezeigt`}
              className="text-sm text-gray-500 tabular-nums"
            >
              <span aria-hidden="true" className="sm:hidden">
                {visibleCount} / {totalCount} Touren
              </span>
              <span aria-hidden="true" className="hidden sm:inline">
                {visibleCount} von {totalCount} Touren angezeigt
              </span>
              <span className="sr-only">
                {visibleCount} von {totalCount} Touren angezeigt
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Filter panel */}
      <div
        id={filterPanelId}
        hidden={!filtersOpen}
        aria-hidden={!filtersOpen}
        className="border-t border-gray-100 bg-gray-50/60 px-6 py-4 flex flex-col gap-4"
      >
        <ChipFilterRow
          label="Status"
          resetLabel="Status-Filter zurücksetzen"
          options={filters.statuses}
          selected={filters.selectedStatuses}
          onChange={filters.setSelectedStatuses}
          ariaLabel={(s) => STATUS_ARIA_LABELS[s]}
          renderChip={(s, active) => (
            <>
              <span
                aria-hidden="true"
                className={`inline-block h-2 w-2 rounded-full shrink-0 ${active ? "bg-white/80" : STATUS_COLORS[s]}`}
              />
              {STATUS_LABELS[s]}
            </>
          )}
        />

        <ChipFilterRow
          label="Typ"
          resetLabel="Typ-Filter zurücksetzen"
          options={filters.tourTypes}
          selected={filters.selectedTourTypes}
          onChange={filters.setSelectedTourTypes}
          renderChip={(tt) => TOUR_TYPE_LABEL.get(tt) ?? tt}
        />

        <ChipFilterRow
          label="Anlass"
          resetLabel="Anlass-Filter zurücksetzen"
          options={filters.eventTypes}
          selected={filters.selectedEventTypes}
          onChange={filters.setSelectedEventTypes}
          renderChip={(et) => et}
        />

        <ChipFilterRow
          label="Wochentag"
          resetLabel="Wochentag-Filter zurücksetzen"
          options={WEEKDAY_KEYS}
          selected={filters.selectedWeekdays}
          onChange={filters.setSelectedWeekdays}
          renderChip={(key) => WEEKDAY_BY_KEY.get(key)?.label}
          // Visible text first (WCAG 2.5.3 label in name), full day for screen readers.
          ariaLabel={(key) => {
            const day = WEEKDAY_BY_KEY.get(key);
            return day ? `${day.label} (${day.fullName})` : String(key);
          }}
        />

        <div className="border-t border-gray-100 pt-4">
          <button
            type="button"
            aria-expanded={advancedOpen}
            onClick={() => setAdvancedOpen((v) => !v)}
            className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900"
          >
            <span>Erweiterte Filter</span>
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
                className="inline-flex items-center justify-center h-5 min-w-5 rounded-full bg-blue-600 px-2 text-[11px] font-bold leading-none text-white"
                aria-label={`${advancedActiveCount} erweiterte Filter aktiv`}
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
                className="inline-flex items-center gap-2 rounded-full text-sm text-gray-700 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${filters.showPastTours ? "bg-blue-600" : "bg-gray-200"}`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${filters.showPastTours ? "translate-x-5" : "translate-x-0"}`}
                  />
                </span>
                <span>Vergangene Touren anzeigen</span>
              </button>
            </div>

            <ChipFilterRow
              label="Jahr"
              resetLabel="Jahr-Filter zurücksetzen"
              options={filters.years}
              selected={filters.selectedYears}
              onChange={filters.setSelectedYears}
              renderChip={(y) => y}
            />

            <ChipFilterRow
              label="Gruppe"
              resetLabel="Gruppen-Filter zurücksetzen"
              options={filters.groups}
              selected={filters.selectedGroups}
              onChange={filters.setSelectedGroups}
              renderChip={orDash}
              ariaLabel={unknownIfEmpty}
            />

            <ChipFilterRow
              label="Dauer (Tage)"
              resetLabel="Dauer-Filter zurücksetzen"
              options={filters.durations}
              selected={filters.selectedDurations}
              onChange={filters.setSelectedDurations}
              renderChip={(d) => d}
              ariaLabel={formatDuration}
            />

            <ChipFilterRow
              label="Schwierigkeit"
              resetLabel="Schwierigkeits-Filter zurücksetzen"
              options={filters.difficulties}
              selected={filters.selectedDifficulties}
              onChange={filters.setSelectedDifficulties}
              renderChip={orDash}
              ariaLabel={unknownIfEmpty}
            />

            {filters.leaders.length > 1 && (
              <SearchableFilterRow
                labelId={leaderLabelId}
                label="Leiter/in"
                placeholder="Nach Name suchen…"
                items={filters.leaders}
                selected={filters.selectedLeaders}
                onItemsChange={filters.setSelectedLeaders}
                notFoundMessage="Keine Leiter/innen gefunden"
                resetLabel="Leiter/in-Filter zurücksetzen"
              />
            )}

            {filters.titles.length > 1 && (
              <SearchableFilterRow
                labelId={titleLabelId}
                label="Titel"
                placeholder="Nach Titel suchen…"
                items={filters.titles}
                selected={filters.selectedTitles}
                onItemsChange={filters.setSelectedTitles}
                notFoundMessage="Keine Titel gefunden"
                resetLabel="Titel-Filter zurücksetzen"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
});
