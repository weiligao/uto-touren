"use client";

import { STATUS_ARIA_LABELS, STATUS_COLORS, STATUS_LABELS, TOUR_TYPES } from "@/lib/constants";
import type { TourStatus } from "@/lib/types";
import { formatDuration } from "@/lib/utils";
import { memo, useId, useState } from "react";
import { chipActive, chipBase, chipInactive, toggleSet } from "./filters/chips";
import { FilterRow } from "./filters/FilterRow";
import { SearchableFilterRow } from "./filters/SearchableFilterRow";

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

export const ResultsHeader = memo(function ResultsHeader({
  totalScraped,
  visibleCount,
  years,
  selectedYears,
  onYearsChange,
  tourTypes,
  selectedTourTypes,
  onTourTypesChange,
  statuses,
  selectedStatuses,
  onStatusesChange,
  selectedWeekdays,
  onWeekdaysChange,
  durations,
  selectedDurations,
  onDurationsChange,
  difficulties,
  selectedDifficulties,
  onDifficultiesChange,
  eventTypes,
  selectedEventTypes,
  onEventTypesChange,
  groups,
  selectedGroups,
  onGroupsChange,
  leaders,
  selectedLeaders,
  onLeadersChange,
  titles,
  selectedTitles,
  onTitlesChange,
  showPastTours,
  onShowPastToursChange,
}: {
  totalScraped: number;
  visibleCount: number;
  years?: string[];
  selectedYears?: Set<string>;
  onYearsChange?: (v: Set<string>) => void;
  tourTypes?: string[];
  selectedTourTypes?: Set<string>;
  onTourTypesChange?: (v: Set<string>) => void;
  statuses?: TourStatus[];
  selectedStatuses?: Set<TourStatus>;
  onStatusesChange?: (v: Set<TourStatus>) => void;
  selectedWeekdays?: Set<number>;
  onWeekdaysChange?: (v: Set<number>) => void;
  durations?: number[];
  selectedDurations?: Set<number>;
  onDurationsChange?: (v: Set<number>) => void;
  difficulties?: string[];
  selectedDifficulties?: Set<string>;
  onDifficultiesChange?: (v: Set<string>) => void;
  eventTypes?: string[];
  selectedEventTypes?: Set<string>;
  onEventTypesChange?: (v: Set<string>) => void;
  groups?: string[];
  selectedGroups?: Set<string>;
  onGroupsChange?: (v: Set<string>) => void;
  leaders?: string[];
  selectedLeaders?: Set<string>;
  onLeadersChange?: (v: Set<string>) => void;
  titles?: string[];
  selectedTitles?: Set<string>;
  onTitlesChange?: (v: Set<string>) => void;
  showPastTours: boolean;
  onShowPastToursChange: (v: boolean) => void;
}) {
  const hasFilterRows =
    !!(years && years.length > 1) ||
    !!(tourTypes && tourTypes.length > 1) ||
    !!(statuses && statuses.length > 1) ||
    // Weekday chips are fixed (always 7 options), so show whenever the handler is provided.
    !!onWeekdaysChange ||
    !!(durations && durations.length > 1) ||
    !!(difficulties && difficulties.length > 1) ||
    !!(eventTypes && eventTypes.length > 1) ||
    !!(groups && groups.length > 1) ||
    !!(leaders && leaders.length > 1) ||
    !!(titles && titles.length > 1);
  const activeFilterCount =
    (selectedYears?.size ?? 0) +
    (selectedTourTypes?.size ?? 0) +
    (selectedStatuses?.size ?? 0) +
    (selectedWeekdays?.size ?? 0) +
    (selectedDurations?.size ?? 0) +
    (selectedDifficulties?.size ?? 0) +
    (selectedEventTypes?.size ?? 0) +
    (selectedGroups?.size ?? 0) +
    (selectedLeaders?.size ?? 0) +
    (selectedTitles?.size ?? 0);
  const [filtersOpen, setFiltersOpen] = useState(true);
  const advancedActiveCount =
    (showPastTours ? 1 : 0) +
    (selectedYears?.size ?? 0) +
    (selectedGroups?.size ?? 0) +
    (selectedDurations?.size ?? 0) +
    (selectedDifficulties?.size ?? 0) +
    (selectedLeaders?.size ?? 0) +
    (selectedTitles?.size ?? 0);
  const [advancedOpenLocal, setAdvancedOpenLocal] = useState(advancedActiveCount > 0);
  const advancedOpen = advancedOpenLocal;

  const filterPanelId = useId();
  const yearLabelId = useId();
  const tourTypeLabelId = useId();
  const statusLabelId = useId();
  const weekdayLabelId = useId();
  const durationLabelId = useId();
  const difficultyLabelId = useId();
  const eventTypeLabelId = useId();
  const groupLabelId = useId();
  const leaderLabelId = useId();
  const titleLabelId = useId();

  return (
    <div className="border-b border-gray-200">
      {/* Header bar */}
      <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <h2 className="text-lg font-semibold text-gray-800">Touren</h2>
        <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-12">
          {hasFilterRows && (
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
          )}
          <span
            aria-live="polite"
            title={`${visibleCount} von ${totalScraped} Touren angezeigt`}
            className="text-sm text-gray-500 tabular-nums"
          >
            <span aria-hidden="true" className="sm:hidden">
              {visibleCount} / {totalScraped} Touren
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              {visibleCount} von {totalScraped} Touren angezeigt
            </span>
            <span className="sr-only">
              {visibleCount} von {totalScraped} Touren angezeigt
            </span>
          </span>
        </div>
      </div>

      {/* Filter panel */}
      {hasFilterRows && (
        <div
          id={filterPanelId}
          hidden={!filtersOpen}
          aria-hidden={!filtersOpen}
          className="border-t border-gray-100 bg-gray-50/60 px-6 py-4 flex flex-col gap-4"
        >
          {statuses && statuses.length > 1 && (
            <FilterRow
              labelId={statusLabelId}
              label="Status"
              hasActive={!!selectedStatuses?.size}
              onReset={() => onStatusesChange?.(new Set())}
              resetLabel="Status-Filter zurücksetzen"
            >
              {statuses.map((s) => {
                const active = selectedStatuses?.has(s) ?? false;
                return (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={active}
                    aria-label={STATUS_ARIA_LABELS[s]}
                    onClick={() => onStatusesChange?.(toggleSet(selectedStatuses, s))}
                    className={`${chipBase} ${active ? chipActive : chipInactive}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`inline-block h-2 w-2 rounded-full shrink-0 ${active ? "bg-white/80" : STATUS_COLORS[s]}`}
                    />
                    {STATUS_LABELS[s]}
                  </button>
                );
              })}
            </FilterRow>
          )}

          {tourTypes && tourTypes.length > 1 && (
            <FilterRow
              labelId={tourTypeLabelId}
              label="Typ"
              hasActive={!!selectedTourTypes?.size}
              onReset={() => onTourTypesChange?.(new Set())}
              resetLabel="Typ-Filter zurücksetzen"
            >
              {tourTypes.map((tt) => {
                const active = selectedTourTypes?.has(tt) ?? false;
                return (
                  <button
                    key={tt}
                    type="button"
                    aria-pressed={active}
                    aria-label={TOUR_TYPE_LABEL.get(tt) ?? tt}
                    onClick={() => onTourTypesChange?.(toggleSet(selectedTourTypes, tt))}
                    className={`${chipBase} ${active ? chipActive : chipInactive}`}
                  >
                    {TOUR_TYPE_LABEL.get(tt) ?? tt}
                  </button>
                );
              })}
            </FilterRow>
          )}

          {eventTypes && eventTypes.length > 1 && (
            <FilterRow
              labelId={eventTypeLabelId}
              label="Anlass"
              hasActive={!!selectedEventTypes?.size}
              onReset={() => onEventTypesChange?.(new Set())}
              resetLabel="Anlass-Filter zurücksetzen"
            >
              {eventTypes.map((et) => {
                const active = selectedEventTypes?.has(et) ?? false;
                return (
                  <button
                    key={et}
                    type="button"
                    aria-pressed={active}
                    aria-label={et}
                    onClick={() => onEventTypesChange?.(toggleSet(selectedEventTypes, et))}
                    className={`${chipBase} ${active ? chipActive : chipInactive}`}
                  >
                    {et}
                  </button>
                );
              })}
            </FilterRow>
          )}

          {onWeekdaysChange && (
            <FilterRow
              labelId={weekdayLabelId}
              label="Wochentag"
              hasActive={!!selectedWeekdays?.size}
              onReset={() => onWeekdaysChange(new Set())}
              resetLabel="Wochentag-Filter zurücksetzen"
            >
              {WEEKDAYS.map(({ key, label, fullName }) => {
                const active = selectedWeekdays?.has(key) ?? false;
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    // Visible text first (WCAG 2.5.3 label in name), full day for screen readers.
                    aria-label={`${label} (${fullName})`}
                    onClick={() => onWeekdaysChange(toggleSet(selectedWeekdays, key))}
                    className={`${chipBase} ${active ? chipActive : chipInactive}`}
                  >
                    {label}
                  </button>
                );
              })}
            </FilterRow>
          )}

          <div className="border-t border-gray-100 pt-4">
            <button
              type="button"
              aria-expanded={advancedOpen}
              onClick={() => setAdvancedOpenLocal((v) => !v)}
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
                <button
                  type="button"
                  aria-pressed={showPastTours}
                  onClick={() => onShowPastToursChange(!showPastTours)}
                  aria-label="Abgelaufene Touren anzeigen oder verbergen"
                  className="inline-flex items-center gap-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-0"
                >
                  <span className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-within:ring-2 focus-within:ring-blue-500 focus-within:ring-offset-2 ${showPastTours ? "bg-blue-600" : "bg-gray-200"}`}>
                    <span
                      aria-hidden="true"
                      className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${showPastTours ? "translate-x-5" : "translate-x-0"}`}
                    />
                  </span>
                  <span>Vergangene Touren anzeigen</span>
                </button>
              </div>

              {years && years.length > 1 && (
                <FilterRow
                  labelId={yearLabelId}
                  label="Jahr"
                  hasActive={!!selectedYears?.size}
                  onReset={() => onYearsChange?.(new Set())}
                  resetLabel="Jahr-Filter zurücksetzen"
                >
                  {years.map((y) => {
                    const active = selectedYears?.has(y) ?? false;
                    return (
                      <button
                        key={y}
                        type="button"
                        aria-pressed={active}
                        aria-label={y}
                        onClick={() => onYearsChange?.(toggleSet(selectedYears, y))}
                        className={`${chipBase} ${active ? chipActive : chipInactive}`}
                      >
                        {y}
                      </button>
                    );
                  })}
                </FilterRow>
              )}

              {groups && groups.length > 1 && (
                <FilterRow
                  labelId={groupLabelId}
                  label="Gruppe"
                  hasActive={!!selectedGroups?.size}
                  onReset={() => onGroupsChange?.(new Set())}
                  resetLabel="Gruppen-Filter zurücksetzen"
                >
                  {groups.map((g) => {
                    const active = selectedGroups?.has(g) ?? false;
                    return (
                      <button
                        key={g !== "" ? g : "__empty__"}
                        type="button"
                        aria-pressed={active}
                        aria-label={g !== "" ? g : "Unbekannt"}
                        onClick={() => onGroupsChange?.(toggleSet(selectedGroups, g))}
                        className={`${chipBase} ${active ? chipActive : chipInactive}`}
                      >
                        {g !== "" ? g : "—"}
                      </button>
                    );
                  })}
                </FilterRow>
              )}

              {durations && durations.length > 1 && (
                <FilterRow
                  labelId={durationLabelId}
                  label="Dauer (Tage)"
                  hasActive={!!selectedDurations?.size}
                  onReset={() => onDurationsChange?.(new Set())}
                  resetLabel="Dauer-Filter zurücksetzen"
                >
                  {durations.map((d) => {
                    const active = selectedDurations?.has(d) ?? false;
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={active}
                        aria-label={formatDuration(d)}
                        onClick={() => onDurationsChange?.(toggleSet(selectedDurations, d))}
                        className={`${chipBase} ${active ? chipActive : chipInactive}`}
                      >
                        {d}
                      </button>
                    );
                  })}
                </FilterRow>
              )}

              {difficulties && difficulties.length > 1 && (
                <FilterRow
                  labelId={difficultyLabelId}
                  label="Schwierigkeit"
                  hasActive={!!selectedDifficulties?.size}
                  onReset={() => onDifficultiesChange?.(new Set())}
                  resetLabel="Schwierigkeits-Filter zurücksetzen"
                >
                  {difficulties.map((d) => {
                    const active = selectedDifficulties?.has(d) ?? false;
                    return (
                      <button
                        key={d || "__empty__"}
                        type="button"
                        aria-pressed={active}
                        aria-label={d || "Unbekannt"}
                        onClick={() => onDifficultiesChange?.(toggleSet(selectedDifficulties, d))}
                        className={`${chipBase} ${active ? chipActive : chipInactive}`}
                      >
                        {d || "—"}
                      </button>
                    );
                  })}
                </FilterRow>
              )}

              {leaders && leaders.length > 1 && (
                <SearchableFilterRow
                  labelId={leaderLabelId}
                  label="Leiter/in"
                  placeholder="Nach Name suchen…"
                  items={leaders}
                  selected={selectedLeaders}
                  onItemsChange={onLeadersChange}
                  notFoundMessage="Keine Leiter/innen gefunden"
                  resetLabel="Leiter/in-Filter zurücksetzen"
                  dropdownId="leader-dropdown"
                />
              )}

              {titles && titles.length > 1 && (
                <SearchableFilterRow
                  labelId={titleLabelId}
                  label="Titel"
                  placeholder="Nach Titel suchen…"
                  items={titles}
                  selected={selectedTitles}
                  onItemsChange={onTitlesChange}
                  notFoundMessage="Keine Titel gefunden"
                  resetLabel="Titel-Filter zurücksetzen"
                  dropdownId="title-dropdown"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});



