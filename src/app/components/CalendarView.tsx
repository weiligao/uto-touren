"use client";

import { STATUS_COLORS } from "@/lib/constants";
import type { Tour } from "@/lib/types";
import { parseDateString } from "@/lib/utils";
import type { CalendarRef, EventClickInfo, EventDisplayInfo } from "@fullcalendar/react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import deLocale from "@fullcalendar/react/locales/de";
import "@fullcalendar/react/skeleton.css";
import classicThemePlugin from "@fullcalendar/react/themes/classic";
import "@fullcalendar/react/themes/classic/palette.css";
import "@fullcalendar/react/themes/classic/theme.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./calendar-theme.css";
import { ResultsHeader } from "./ResultsHeader";
import { TourTooltip } from "./TourTooltip";
import type { SelectedFilters } from "./useFilterState";
import { useFilterState } from "./useFilterState";

// Swipe gesture constants
const SWIPE_THRESHOLD_PX = 50;

/** Format a Date to YYYY-MM-DD string in local timezone (no ISO conversion) */
function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

interface CalendarTour {
  tour: Tour & { start_date: string };
  startDate: Date;
  days: number;
}

export function CalendarView({
  tours,
  year,
  selectedFilters,
}: {
  tours: Tour[];
  year: string;
  selectedFilters: SelectedFilters;
}) {
  const yearNum = parseInt(year, 10);
  const calendarRef = useRef<CalendarRef>(null);

  // Handle swipe gestures and keyboard navigation for month navigation
  useEffect(() => {
    const container = calendarContainerRef.current;
    if (!container) {
      return;
    }

    const handleTouchStart = (e: TouchEvent) => {
      if (!e.touches[0]) {
        return;
      }
      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!e.changedTouches[0]) {
        return;
      }
      // Defensive check: touchStartRef may not be initialized if touchStart didn't fire
      const { x: startX = 0, y: startY = 0 } = touchStartRef.current || {};
      const endX = e.changedTouches[0].clientX;
      const endY = e.changedTouches[0].clientY;

      const deltaX = endX - startX;
      const deltaY = endY - startY;

      // Only register swipe if horizontal movement is significantly greater than vertical
      // and swipe distance exceeds threshold
      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > SWIPE_THRESHOLD_PX) {
        e.preventDefault();
        if (deltaX > 0) {
          // Swiped right: go to previous month
          calendarRef.current?.getApi()?.prev();
        } else {
          // Swiped left: go to next month
          calendarRef.current?.getApi()?.next();
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Allow keyboard navigation (arrow keys) for better a11y
      if (e.key === "ArrowLeft") {
        calendarRef.current?.getApi()?.prev();
      } else if (e.key === "ArrowRight") {
        calendarRef.current?.getApi()?.next();
      }
    };

    container.addEventListener("touchstart", handleTouchStart, { passive: true });
    container.addEventListener("touchend", handleTouchEnd);
    container.addEventListener("keydown", handleKeyDown);

    return () => {
      container.removeEventListener("touchstart", handleTouchStart);
      container.removeEventListener("touchend", handleTouchEnd);
      container.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const calendarTours = useMemo<CalendarTour[]>(
    () =>
      tours
        .filter((tour): tour is Tour & { start_date: string } => tour.start_date !== null)
        .map((tour) => ({
          tour,
          startDate: parseDateString(tour.start_date),
          days: Math.max(1, tour.duration_days),
        })),
    [tours],
  );

  const toursList = useMemo(() => calendarTours.map((ct) => ct.tour), [calendarTours]);
  const {
    years,
    selectedYears,
    setSelectedYears,
    tourTypes,
    selectedTourTypes,
    setSelectedTourTypes,
    statuses,
    selectedStatuses,
    setSelectedStatuses,
    selectedWeekdays,
    setSelectedWeekdays,
    durations,
    selectedDurations,
    setSelectedDurations,
    difficulties,
    selectedDifficulties,
    setSelectedDifficulties,
    eventTypes,
    selectedEventTypes,
    setSelectedEventTypes,
    groups,
    selectedGroups,
    setSelectedGroups,
    leaders,
    selectedLeaders,
    setSelectedLeaders,
    titles,
    matchesTour,
  } = useFilterState(toursList, selectedFilters);

  const visibleCalendarTours = useMemo(
    () => calendarTours.filter((ct) => matchesTour(ct.tour)),
    [calendarTours, matchesTour],
  );

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const eventAnchorRef = useRef<HTMLElement | null>(null);
  const touchStartRef = useRef({ x: 0, y: 0 });
  const calendarContainerRef = useRef<HTMLDivElement>(null);

  // Calculate min/max month boundaries from visible tours (using timestamps for efficiency)
  const { minDate, maxDate } = useMemo(() => {
    if (visibleCalendarTours.length === 0) {
      return { minDate: null, maxDate: null };
    }
    let minTime = visibleCalendarTours[0].startDate.getTime();
    let maxTime = visibleCalendarTours[0].startDate.getTime();
    for (const ct of visibleCalendarTours) {
      const startTime = ct.startDate.getTime();
      if (startTime < minTime) {
        minTime = startTime;
      }
      const endDate = new Date(ct.startDate);
      endDate.setDate(endDate.getDate() + ct.days - 1);
      const endTime = endDate.getTime();
      if (endTime > maxTime) {
        maxTime = endTime;
      }
    }
    return { minDate: new Date(minTime), maxDate: new Date(maxTime) };
  }, [visibleCalendarTours]);
  const events = useMemo(
    () =>
      visibleCalendarTours.map((ct, index) => {
        const endDate = new Date(ct.startDate);
        endDate.setDate(endDate.getDate() + Math.max(0, ct.days - 1));

        const exclusiveEnd = new Date(endDate);
        exclusiveEnd.setDate(exclusiveEnd.getDate() + 1);

        return {
          // Use detail_url for unique ID, fallback to combination with index for safety
          id: ct.tour.detail_url ?? `tour-${ct.tour.start_date}-${index}`,
          title: ct.tour.title,
          start: formatLocalDate(ct.startDate),
          end: formatLocalDate(exclusiveEnd),
          extendedProps: {
            tour: ct.tour,
            days: ct.days,
          },
        };
      }),
    [visibleCalendarTours],
  );

  // Detect initial month to show first upcoming tour
  const initialDate = useMemo(() => {
    if (visibleCalendarTours.length === 0) {
      return new Date(yearNum, 0, 1);
    }
    const firstTour = visibleCalendarTours[0];
    return firstTour.startDate;
  }, [visibleCalendarTours, yearNum]);

  const handleEventClick = useCallback((info: EventClickInfo) => {
    eventAnchorRef.current = info.el;
    setSelectedEventId(info.event.id);
  }, []);

  // Memoize eventContent to avoid recreating on every render
  const renderEventContent = useCallback(
    ({ event }: EventDisplayInfo) => {
      const tour = event.extendedProps?.tour as Tour | undefined;
      if (!tour) {
        return null;
      }

      const dotColor = STATUS_COLORS[tour.status] ?? STATUS_COLORS.unknown;

      return (
        <button
          type="button"
          className="w-full flex items-center gap-1 px-1 py-0.5 rounded text-[10px] leading-tight text-gray-700 bg-blue-50 hover:bg-blue-100 cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-400"
          onClick={(e) => { e.stopPropagation(); eventAnchorRef.current = e.currentTarget as HTMLElement; setSelectedEventId(event.id); }}
          aria-label={`Tour öffnen: ${tour.title}`}
        >
          <span aria-hidden="true" className={`shrink-0 inline-block h-2 w-2 rounded-full ${dotColor}`} />
          <span className="truncate font-medium">{tour.title}</span>
        </button>
      );
    },
    [setSelectedEventId],
  );

  // Create event map for O(1) lookup instead of O(n) search
  const eventMap = useMemo(
    () => new Map(events.map((e) => [e.id, e])),
    [events],
  );

  const selectedTour = useMemo(() => {
    if (!selectedEventId) { return null; }
    const event = eventMap.get(selectedEventId);
    if (!event) { return null; }
    return event.extendedProps.tour as Tour;
  }, [selectedEventId, eventMap]);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <ResultsHeader
        totalScraped={calendarTours.length}
        visibleCount={visibleCalendarTours.length}
        years={years}
        selectedYears={selectedYears}
        onYearsChange={setSelectedYears}
        tourTypes={tourTypes}
        selectedTourTypes={selectedTourTypes}
        onTourTypesChange={setSelectedTourTypes}
        statuses={statuses}
        selectedStatuses={selectedStatuses}
        onStatusesChange={setSelectedStatuses}
        selectedWeekdays={selectedWeekdays}
        onWeekdaysChange={setSelectedWeekdays}
        durations={durations}
        selectedDurations={selectedDurations}
        onDurationsChange={setSelectedDurations}
        difficulties={difficulties}
        selectedDifficulties={selectedDifficulties}
        onDifficultiesChange={setSelectedDifficulties}
        eventTypes={eventTypes}
        selectedEventTypes={selectedEventTypes}
        onEventTypesChange={setSelectedEventTypes}
        groups={groups}
        selectedGroups={selectedGroups}
        onGroupsChange={setSelectedGroups}
        leaders={leaders}
        selectedLeaders={selectedLeaders}
        onLeadersChange={setSelectedLeaders}
        titles={titles}
        selectedTitles={selectedFilters.selectedTitles}
        onTitlesChange={selectedFilters.setSelectedTitles}
        showPastTours={selectedFilters.showPastTours}
        onShowPastToursChange={selectedFilters.setShowPastTours}
      />
      <hr className="border-t-2 border-gray-200 m-0" />

      <div ref={calendarContainerRef} className="uto-calendar relative p-4 focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 rounded" role="region" tabIndex={0} aria-label="Tourkalender, navigierbar mit Pfeil-Tasten oder Wischgeste">
        <FullCalendar
          ref={calendarRef}
          plugins={[classicThemePlugin, dayGridPlugin]}
          initialView="dayGridMonth"
          // v7 hides the toolbar by default; restore the v6 default layout
          headerToolbar={{ start: "title", end: "today prev,next" }}
          dayHeaderClass="bg-gray-50 text-xs font-semibold text-gray-700"
          dayCellClass={(info) => (info.isOther ? "bg-gray-50 opacity-50" : "hover:bg-sky-50")}
          dayCellTopInnerClass="text-xs text-gray-600"
          buttonClass="text-xs font-medium"
          initialDate={initialDate}
          events={events}
          locale={deLocale}
          eventContent={renderEventContent}
          height="auto"
          contentHeight="auto"
          eventClick={handleEventClick}
          fixedWeekCount={false}
          validRange={{
            start: minDate ? new Date(minDate.getFullYear(), minDate.getMonth(), 1) : undefined,
            end: maxDate ? new Date(maxDate.getFullYear(), maxDate.getMonth() + 1, 0) : undefined,
          }}
          displayEventTime={false}
          displayEventEnd={false}
          eventDisplay="block"
        />
      </div>

      {selectedTour && selectedEventId && (
        <TourTooltip
          tour={selectedTour}
          anchorRef={eventAnchorRef}
          onClose={() => setSelectedEventId(null)}
        />
      )}
    </div>
  );
}
