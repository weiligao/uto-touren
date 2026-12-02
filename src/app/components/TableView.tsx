"use client";

import { EVENT_TYPE_KURS, EVENT_TYPE_TOUR, STATUS_LABELS, TABLE_ROWS_PER_PAGE } from "@/lib/constants";
import type { Tour } from "@/lib/types";
import { parseDateString } from "@/lib/dates";
import { formatDuration, formatGroups, isKurs, unknownIfEmpty } from "@/lib/utils";
import { memo, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { Difficulty } from "./Difficulty";
import { CalendarExportButtons } from "./IcsButton";
import { StatusMark } from "./StatusMark";
import { TourTitle } from "./TourTitle";

const TYPE_COLUMN = "Typ";

const TABLE_COLUMNS: { label: string; center?: boolean }[] = [
  { label: "Status", center: true },
  { label: TYPE_COLUMN },
  { label: "Anlass" },
  { label: "Dauer" },
  { label: "Schwierigkeit" },
  { label: "Gruppe" },
  { label: "Titel" },
  { label: "Leiter/in" },
];
/** Columns shown, without "Typ" where every tour has the same type. */
function visibleColumns(showType: boolean) {
  return showType ? TABLE_COLUMNS : TABLE_COLUMNS.filter((col) => col.label !== TYPE_COLUMN);
}

// --- Date grouping helpers ---

type DateGroup = {
  startKey: string; // YYYY-MM-DD
  items: Array<{ tour: Tour; i: number }>;
};

const DATE_GROUP_FORMAT = new Intl.DateTimeFormat("de-CH", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

function formatGroupDate(dateKey: string): string {
  if (!dateKey) {
    return "Datum unbekannt";
  }
  return DATE_GROUP_FORMAT.format(parseDateString(dateKey));
}

function groupByDate(items: Array<{ tour: Tour; i: number }>): DateGroup[] {
  const map = new Map<string, DateGroup>();
  for (const item of items) {
    const key = item.tour.start_date || "";
    if (!map.has(key)) {
      map.set(key, { startKey: key, items: [] });
    }
    const group = map.get(key);
    if (group) {
      group.items.push(item);
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (!a.startKey) {
      return 1;
    }
    if (!b.startKey) {
      return -1;
    }
    if (a.startKey < b.startKey) {
      return -1;
    }
    if (a.startKey > b.startKey) {
      return 1;
    }
    return 0;
  });
}

const TourRow = memo(function TourRow({
  tour,
  i,
  expanded,
  onToggle,
  showType,
  colSpan,
}: {
  tour: Tour;
  i: number;
  expanded: boolean;
  onToggle: (i: number) => void;
  showType: boolean;
  colSpan: number;
}) {
  return (
    <>
      <tr className="hover:bg-rock-50 transition-colors border-b border-rock-100">
        <td className="hidden sm:table-cell px-4 py-3 text-center">
          <StatusMark status={tour.status} labelled className="h-3 w-3" />
        </td>
        {showType && (
          <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap text-rock-700">
            {unknownIfEmpty(tour.tour_type)}
          </td>
        )}
        <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap text-rock-700">
          {isKurs(tour.difficulty) ? EVENT_TYPE_KURS : EVENT_TYPE_TOUR}
        </td>
        <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap text-rock-700">
          {formatDuration(tour.duration_days)}
        </td>
        <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap text-rock-700">
          <Difficulty value={tour.difficulty} />
        </td>
        <td className="hidden sm:table-cell px-4 py-3 text-rock-700">{formatGroups(tour.group)}</td>
        <td className="px-4 py-3 text-rock-900">
          <span className="inline-flex items-center gap-1.5">
            <StatusMark status={tour.status} className="sm:hidden h-2.5 w-2.5" />
            <span className="sr-only sm:hidden">{STATUS_LABELS[tour.status]}</span>
            <TourTitle title={tour.title} url={tour.detail_url} />
          </span>
        </td>
        <td className="hidden sm:table-cell px-4 py-3 text-rock-700">{unknownIfEmpty(tour.leader)}</td>
        <td className="hidden sm:table-cell px-3 py-3 text-center">
          <CalendarExportButtons tour={tour} compact />
        </td>
        <td className="sm:hidden sticky right-0 z-10 bg-surface px-2 pr-4 py-3 text-center">
          <button
            type="button"
            onClick={() => onToggle(i)}
            className="flex items-center justify-center min-h-11 w-11 rounded text-rock-500 hover:text-rock-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-glacier-500 focus:ring-offset-0 transition-colors"
            aria-expanded={expanded}
            aria-controls={`tour-detail-${i}`}
            aria-label={expanded ? `${tour.title} zuklappen` : `${tour.title} aufklappen`}
          >
            <svg
              aria-hidden="true"
              className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </td>
      </tr>
      <tr id={`tour-detail-${i}`} hidden={!expanded} className="sm:hidden bg-rock-50 border-b border-rock-100">
        <td colSpan={colSpan} className="px-4 py-3">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
            <div>
              <dt className="font-medium text-rock-500">Status</dt>
              <dd className="flex items-center gap-1.5 text-rock-800">
                <StatusMark status={tour.status} />
                {STATUS_LABELS[tour.status]}
              </dd>
            </div>
            {showType && (
              <div>
                <dt className="font-medium text-rock-500">Typ</dt>
                <dd className="text-rock-800">{unknownIfEmpty(tour.tour_type)}</dd>
              </div>
            )}
            <div>
              <dt className="font-medium text-rock-500">Anlass</dt>
              <dd className="text-rock-800">{isKurs(tour.difficulty) ? EVENT_TYPE_KURS : EVENT_TYPE_TOUR}</dd>
            </div>
            <div>
              <dt className="font-medium text-rock-500">Dauer</dt>
              <dd className="text-rock-800">{formatDuration(tour.duration_days)}</dd>
            </div>
            <div>
              <dt className="font-medium text-rock-500">Schwierigkeit</dt>
              <dd className="text-rock-800">
                <Difficulty value={tour.difficulty} />
              </dd>
            </div>
            <div>
              <dt className="font-medium text-rock-500">Gruppe</dt>
              <dd className="text-rock-800">{formatGroups(tour.group)}</dd>
            </div>
            <div>
              <dt className="font-medium text-rock-500">Leiter/in</dt>
              <dd className="text-rock-800">{unknownIfEmpty(tour.leader)}</dd>
            </div>
            <div className="flex items-end">
              <CalendarExportButtons tour={tour} />
            </div>
          </dl>
        </td>
      </tr>
    </>
  );
});

/**
 * Table of tours, grouped by start date. On the home page it shows the tours that pass
 * the filters (filtering happens in HomeClient); the tour type pages show all their
 * upcoming tours in one page.
 */
export function TableView({
  tours,
  totalCount,
  onResetFilters,
  pageSize = TABLE_ROWS_PER_PAGE,
  showType = true,
}: {
  /** Tours to show, already filtered. */
  tours: Tour[];
  /** Number of loaded tours before filtering, to tell "no tours" from "no matches". */
  totalCount: number;
  /** Shown as a button when no tour matches the filters. Optional: server pages can't pass functions. */
  onResetFilters?: () => void;
  /** Rows shown at first and added by each "Mehr anzeigen". */
  pageSize?: number;
  /** Show the tour type; off where every tour has the same type, e.g. a single-type page. */
  showType?: boolean;
}) {
  const columns = visibleColumns(showType);
  // +1 calendar-button column (desktop only) +1 expand-button column (mobile only)
  const colSpan = columns.length + 2;
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [itemsToShow, setItemsToShow] = useState(pageSize);
  const [, startTransition] = useTransition();
  const tableScrollRef = useRef<HTMLDivElement>(null);

  const toggleRow = useCallback((i: number) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(i)) {
        next.delete(i);
      } else {
        next.add(i);
      }
      return next;
    });
  }, []);

  const visibleTours = useMemo(() => tours.map((tour, i) => ({ tour, i })), [tours]);

  const paginatedTours = useMemo(() => visibleTours.slice(0, itemsToShow), [visibleTours, itemsToShow]);

  const groupedTours = useMemo(() => groupByDate(paginatedTours), [paginatedTours]);

  // Start again at the first page, with all rows collapsed, whenever the tours change:
  // HomeClient memoizes the filtered list, so a new array means other filters or newly
  // loaded data. Comparing counts instead missed filter changes with equal results, and
  // expanded rows (keyed by position) then pointed at different tours.
  // Adjusting state during render avoids an extra render with the stale page:
  // https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
  const [pagedTours, setPagedTours] = useState(tours);
  if (pagedTours !== tours) {
    setPagedTours(tours);
    setExpandedRows(new Set());
    setItemsToShow(pageSize);
  }

  // Update scroll shadow visibility based on scroll position and overflow
  useEffect(() => {
    const el = tableScrollRef.current;
    if (!el) {
      return;
    }
    const wrapper = el.parentElement;
    if (!wrapper?.classList) {
      return;
    } // Guard: ensure wrapper has classList

    const update = () => {
      const hasOverflow = el.scrollWidth > el.clientWidth;
      const atStart = el.scrollLeft <= 1;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;

      wrapper.classList.toggle("scroll-shadow-left", hasOverflow && !atStart);
      wrapper.classList.toggle("scroll-shadow-right", hasOverflow && !atEnd);
    };

    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);

    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  return (
    <>
      <div className="scroll-shadow-wrapper">
        <div ref={tableScrollRef} className="overflow-x-auto">
          <table className="w-full text-sm" aria-label="Tourenliste">
            <thead className="hidden sm:table-header-group bg-rock-50 border-b border-rock-200">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.label}
                    scope="col"
                    className={`px-4 py-3 font-medium text-rock-600 ${col.center ? "text-center" : "text-left"}`}
                  >
                    {col.label}
                  </th>
                ))}
                <th scope="col" className="px-2 py-3 w-8" aria-label="Zum Kalender hinzufügen" />
              </tr>
            </thead>
            {visibleTours.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={colSpan} className="px-6 py-16 text-center text-sm text-rock-500">
                    {totalCount === 0 ? (
                      "Keine Touren gefunden."
                    ) : (
                      <>
                        <p className="mb-3">Keine Touren für diese Filter.</p>
                        {onResetFilters && (
                          <button
                            type="button"
                            onClick={onResetFilters}
                            className="inline-flex items-center px-3 py-1.5 rounded-md border border-rock-300 bg-surface text-xs font-medium text-rock-700 hover:bg-rock-50 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-glacier-500"
                          >
                            Filter zurücksetzen
                          </button>
                        )}
                      </>
                    )}
                  </td>
                </tr>
              </tbody>
            ) : (
              groupedTours.map((group, groupIndex) => (
                <tbody
                  key={group.startKey || "__unknown__"}
                  aria-labelledby={`date-group-${group.startKey || "unknown"}`}
                >
                  {/* Date group header — scope="rowgroup" + aria-labelledby covers both spec-compliant and legacy AT */}
                  {/* On phones the column headers are hidden, so the first group's rule would sit on
                      the panel's top edge; it starts below the headers from sm up. */}
                  <tr className={`bg-rock-50 border-rock-800/70 ${groupIndex === 0 ? "sm:border-t" : "border-t"}`}>
                    <th
                      id={`date-group-${group.startKey || "unknown"}`}
                      scope="rowgroup"
                      colSpan={colSpan}
                      className="px-4 pt-3 pb-1.5 text-left font-normal"
                    >
                      <time
                        dateTime={group.startKey || undefined}
                        className="text-sm font-bold text-rock-900 tabular-nums"
                      >
                        {formatGroupDate(group.startKey)}
                      </time>
                    </th>
                  </tr>
                  {group.items.map(({ tour, i }) => (
                    <TourRow
                      key={tour.detail_url ?? i}
                      tour={tour}
                      i={i}
                      expanded={expandedRows.has(i)}
                      onToggle={toggleRow}
                      showType={showType}
                      colSpan={colSpan}
                    />
                  ))}
                </tbody>
              ))
            )}
          </table>
        </div>
      </div>
      {itemsToShow < visibleTours.length && (
        <div className="px-4 py-4 border-t border-rock-200 bg-rock-50 text-center">
          {/* The visible text is the accessible name (WCAG 2.5.3). Focus stays on the
              button after a click, so keyboard users can keep loading more; the ring
              only shows for keyboard focus. */}
          <button
            type="button"
            onClick={() => startTransition(() => setItemsToShow((prev) => prev + pageSize))}
            className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3 sm:py-2 rounded-md border border-rock-300 bg-surface text-sm font-medium text-rock-700 hover:bg-rock-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-glacier-500 focus-visible:ring-offset-0 transition-colors cursor-pointer"
          >
            Mehr anzeigen ({itemsToShow} von {visibleTours.length})
          </button>
        </div>
      )}
    </>
  );
}
