"use client";

import { SignInPrompt } from "@/app/components/FavoritesNotice";
import { useMessages } from "@/app/components/LocaleProvider";
import { ResultsHeader } from "@/app/components/ResultsHeader";
import { CalendarSkeleton, ToursSkeleton } from "@/app/components/Skeletons";
import { TableView } from "@/app/components/TableView";
import { useFavorites } from "@/app/components/useFavorites";
import { useFilterState } from "@/app/components/useFilterState";
import { useTourData } from "@/app/useTourData";
import { useUrlFilterState } from "@/app/useUrlFilterState";
import type { ViewMode } from "@/lib/filter-url";
import { yearsToLoad } from "@/lib/tour-years";
import type { Tour } from "@/lib/types";
import dynamic from "next/dynamic";
import type { KeyboardEvent, ReactNode } from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

// Dynamically import CalendarView with SSR disabled to avoid hydration issues with FullCalendar
const CalendarView = dynamic(
  () => import("@/app/components/CalendarView").then((mod) => ({ default: mod.CalendarView })),
  {
    ssr: false,
    loading: () => <CalendarSkeleton />,
  },
);

interface HomeClientProps {
  /** Upcoming tours of the current and next year, read from the cache by the server component. Missing years are empty. */
  initialTours: Tour[];
  /** Number of tours in every year, from the cached counts; null if not known. */
  totalTourCount: number | null;
}

export default function HomeClient({ initialTours, totalTourCount }: HomeClientProps) {
  const { selectedFilters, viewMode, setViewMode } = useUrlFilterState();
  const m = useMessages();
  const { selectedYears, showPastTours, favoritesOnly } = selectedFilters;
  const { favorites, status: favoritesStatus, isFavorite } = useFavorites();

  // Load only the years the current view needs (see yearsToLoad); the server-rendered
  // upcoming tours are shown until their years have loaded.
  const neededYears = useMemo(() => yearsToLoad({ showPastTours, selectedYears }), [showPastTours, selectedYears]);
  const { tours: allTours, loading, loadingMore, failedYears, retry } = useTourData(neededYears, initialTours);
  const nothingLoaded = !loading && allTours.length === 0 && failedYears.length > 0;

  // Filtering lives here, not in the views: computed once, and the filter panel keeps
  // its state when switching between table and calendar.
  const filters = useFilterState(allTours, selectedFilters);
  const { matchesTour } = filters;
  const visibleTours = useMemo(
    () => allTours.filter((tour) => matchesTour(tour) && (!favoritesOnly || isFavorite(tour))),
    [allTours, matchesTour, favoritesOnly, isFavorite],
  );
  // Favorites among the tours that can be shown (past ones only with "show past tours").
  const favoriteCount = useMemo(
    () => allTours.filter((tour) => isFavorite(tour) && (showPastTours || !tour.isPast)).length,
    [allTours, isFavorite, showPastTours],
  );
  // Only some years are loaded, so count all tours from the server's total. Never show
  // less than what is loaded (the total is from the last nightly run, or unknown).
  const totalCount = Math.max(totalTourCount ?? 0, allTours.length);

  // Shown instead of "no matches" while only favorites are shown and none can be: signed
  // out, still loading, or none at all. "None yet" only when nothing is stored:
  // favorites that have passed are hidden with the other past tours, so say how to
  // show them.
  let favoritesEmptyHint: ReactNode;
  if (favoritesOnly && favoriteCount === 0) {
    if (favoritesStatus === "signedOut") {
      favoritesEmptyHint = <SignInPrompt text={m.favorites.signInToSee} />;
    } else if (favoritesStatus === "loading") {
      favoritesEmptyHint = m.favorites.loading;
    } else if (favorites.size === 0) {
      favoritesEmptyHint = m.favorites.empty;
    } else if (!showPastTours) {
      favoritesEmptyHint = m.favorites.noUpcoming(m.results.advanced, m.results.showPast);
    }
  }

  const [showScrollTop, setShowScrollTop] = useState(false);
  const tableTabRef = useRef<HTMLButtonElement>(null);
  const calendarTabRef = useRef<HTMLButtonElement>(null);
  const tableTabId = useId();
  const calendarTabId = useId();
  const viewPanelId = useId();

  // Derive year for CalendarView: use the single selected year, minimum year from allTours if no selection, or current year as fallback.
  const calendarYear = useMemo(() => {
    const [onlyYear] = selectedYears;
    if (selectedYears.size === 1 && onlyYear) {
      return onlyYear;
    }
    if (selectedYears.size === 0 && allTours.length > 0) {
      const parsedYears = allTours
        .map((t) => parseInt(t.start_date.slice(0, 4), 10))
        .filter((year) => Number.isFinite(year));
      if (parsedYears.length > 0) {
        const minYear = parsedYears.reduce((a, b) => (a < b ? a : b));
        if (Number.isFinite(minYear)) {
          return String(minYear);
        }
      }
    }
    return String(new Date().getFullYear());
  }, [selectedYears, allTours]);

  /**
   * Keyboard support for the view tabs (WAI-ARIA tabs pattern): arrow keys move to the
   * other tab and wrap around; Home and End jump to the first and last tab.
   */
  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const otherTab: ViewMode = viewMode === "table" ? "calendar" : "table";
    const targets: Record<string, ViewMode> = {
      Home: "table",
      End: "calendar",
      ArrowLeft: otherTab,
      ArrowRight: otherTab,
    };
    const target = targets[e.key];
    if (!target) {
      return;
    }
    e.preventDefault();
    setViewMode(target);
    (target === "table" ? tableTabRef : calendarTabRef).current?.focus();
  };

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <main id="main-content" className="max-w-7xl mx-auto px-4 py-6">
        {failedYears.length > 0 && (
          <div
            role={nothingLoaded ? "alert" : "status"}
            className={`rounded-lg border p-4 mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${
              nothingLoaded
                ? "bg-alert-error-bg border-alert-error-border"
                : "bg-alert-warn-bg border-alert-warn-border"
            }`}
          >
            <p className={`text-sm font-medium ${nothingLoaded ? "text-alert-error-text" : "text-alert-warn-text"}`}>
              {nothingLoaded ? m.home.loadFailedAll : m.home.loadFailedYears(failedYears.join(", "))}
            </p>
            <button
              type="button"
              onClick={retry}
              className="self-start sm:self-auto shrink-0 rounded-md border border-rock-300 bg-surface px-3 py-1.5 text-sm font-medium text-rock-700 hover:bg-rock-50 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-glacier-500"
            >
              {m.home.retry}
            </button>
          </div>
        )}

        <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
          {loading ? m.home.loading : ""}
          {loadingMore ? m.home.loadingMore : ""}
        </div>

        {/* Shaped like the loaded page; the live region above announces the loading. */}
        {loading && <ToursSkeleton />}

        {!loading && !nothingLoaded && (
          <div>
            <div
              role="tablist"
              aria-label={m.home.viewTabs}
              className="inline-flex w-full sm:w-56 rounded-lg border border-rock-300 bg-surface p-0.5 gap-0.5 mb-4"
            >
              <button
                ref={tableTabRef}
                type="button"
                role="tab"
                aria-selected={viewMode === "table"}
                aria-controls={viewPanelId}
                id={tableTabId}
                tabIndex={viewMode === "table" ? 0 : -1}
                onClick={() => setViewMode("table")}
                onKeyDown={handleTabKeyDown}
                className={`flex-1 rounded-md px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
                  viewMode === "table" ? "bg-accent text-white" : "bg-surface text-rock-700 hover:bg-rock-50"
                }`}
              >
                {m.home.tableTab}
              </button>
              <button
                ref={calendarTabRef}
                type="button"
                role="tab"
                aria-selected={viewMode === "calendar"}
                aria-controls={viewPanelId}
                id={calendarTabId}
                tabIndex={viewMode === "calendar" ? 0 : -1}
                onClick={() => setViewMode("calendar")}
                onKeyDown={handleTabKeyDown}
                className={`flex-1 rounded-md px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
                  viewMode === "calendar" ? "bg-accent text-white" : "bg-surface text-rock-700 hover:bg-rock-50"
                }`}
              >
                {m.home.calendarTab}
              </button>
            </div>

            <div
              id={viewPanelId}
              role="tabpanel"
              tabIndex={0}
              aria-labelledby={viewMode === "table" ? tableTabId : calendarTabId}
            >
              <div className="bg-surface rounded-lg border border-rock-200">
                <ResultsHeader
                  filters={filters}
                  totalCount={totalCount}
                  visibleCount={visibleTours.length}
                  favoriteCount={favoriteCount}
                  loadingMore={loadingMore}
                />
                <hr className="border-t border-rock-200 m-0" />
                {viewMode === "table" ? (
                  <TableView
                    tours={visibleTours}
                    totalCount={allTours.length}
                    onResetFilters={filters.resetFilters}
                    emptyHint={favoritesEmptyHint}
                  />
                ) : (
                  <>
                    {/* The calendar has no empty state of its own; say why it shows nothing. */}
                    {favoritesEmptyHint && (
                      <p className="px-6 py-4 border-b border-rock-200 text-sm text-rock-600">{favoritesEmptyHint}</p>
                    )}
                    <CalendarView tours={visibleTours} year={calendarYear} />
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {showScrollTop && (
        <button
          type="button"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
            })
          }
          className="fixed bottom-6 right-6 z-40 p-3 rounded-full bg-accent text-white shadow-md hover:bg-accent-strong transition-colors cursor-pointer"
          aria-label={m.home.scrollToTop}
        >
          <svg
            aria-hidden="true"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
          </svg>
        </button>
      )}
    </>
  );
}
