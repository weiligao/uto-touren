"use client";

import { StatusMark } from "@/app/components/StatusMark";
import type { Tour } from "@/lib/types";
import { parseDateString } from "@/lib/dates";
import type { CalendarRef, EventClickInfo, EventDisplayInfo, LocaleSingularArg } from "@fullcalendar/react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import deLocale from "@fullcalendar/react/locales/de";
import type { Locale } from "@/lib/i18n";
import { useLocale, useMessages } from "./LocaleProvider";
import "@fullcalendar/react/skeleton.css";
import classicThemePlugin from "@fullcalendar/react/themes/classic";
import "@fullcalendar/react/themes/classic/palette.css";
import "@fullcalendar/react/themes/classic/theme.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./calendar-theme.css";
import { StarIcon } from "./FavoriteButton";
import { TourTooltip } from "./TourTooltip";
import { useFavorites } from "./useFavorites";

// Swipe gesture constants
const SWIPE_THRESHOLD_PX = 50;

/**
 * FullCalendar's own texts (buttons, weekday headers) per UI language. English is
 * FullCalendar's built-in default, so it needs no locale file.
 */
const CALENDAR_LOCALES: Record<Locale, LocaleSingularArg> = { de: deLocale, en: "en" };

/** Format a Date to YYYY-MM-DD string in local timezone (no ISO conversion) */
function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

interface CalendarTour {
  tour: Tour;
  startDate: Date;
  days: number;
}

/** Month calendar of the tours that pass the filters (filtering happens in HomeClient). */
export function CalendarView({
  tours,
  year,
}: {
  /** Tours to show, already filtered. */
  tours: Tour[];
  year: string;
}) {
  const m = useMessages();
  const { isFavorite } = useFavorites();
  const locale = useLocale();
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
      const { x: startX, y: startY } = touchStartRef.current;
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
          calendarRef.current?.getApi().prev();
        } else {
          // Swiped left: go to next month
          calendarRef.current?.getApi().next();
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      // Allow keyboard navigation (arrow keys) for better a11y
      if (e.key === "ArrowLeft") {
        calendarRef.current?.getApi().prev();
      } else if (e.key === "ArrowRight") {
        calendarRef.current?.getApi().next();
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

  const visibleCalendarTours = useMemo<CalendarTour[]>(
    () =>
      tours.map((tour) => ({
        tour,
        startDate: parseDateString(tour.start_date),
        days: Math.max(1, tour.duration_days),
      })),
    [tours],
  );

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const eventAnchorRef = useRef<HTMLElement | null>(null);
  const touchStartRef = useRef({ x: 0, y: 0 });
  const calendarContainerRef = useRef<HTMLDivElement>(null);

  // Calculate min/max month boundaries from visible tours (using timestamps for efficiency)
  const { minDate, maxDate } = useMemo(() => {
    const first = visibleCalendarTours[0];
    if (!first) {
      return { minDate: null, maxDate: null };
    }
    let minTime = first.startDate.getTime();
    let maxTime = first.startDate.getTime();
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
    const firstTour = visibleCalendarTours[0];
    return firstTour ? firstTour.startDate : new Date(yearNum, 0, 1);
  }, [visibleCalendarTours, yearNum]);

  const handleEventClick = useCallback((info: EventClickInfo) => {
    eventAnchorRef.current = info.el;
    setSelectedEventId(info.event.id);
  }, []);

  // Memoize eventContent to avoid recreating on every render
  const renderEventContent = useCallback(
    ({ event }: EventDisplayInfo) => {
      const tour = event.extendedProps.tour as Tour | undefined;
      if (!tour) {
        return null;
      }
      const favorite = isFavorite(tour);

      return (
        <button
          type="button"
          className="w-full flex items-center gap-1 px-1 py-0.5 rounded text-[10px] leading-tight text-rock-700 bg-glacier-50 hover:bg-glacier-100 cursor-pointer focus:outline-none focus:ring-1 focus:ring-glacier-400"
          onClick={(e) => {
            e.stopPropagation();
            eventAnchorRef.current = e.currentTarget;
            setSelectedEventId(event.id);
          }}
          // The status mark is decorative here, so the name carries the status, as the
          // table does; the visible title stays at the start (WCAG 2.5.3).
          aria-label={m.calendar.openTour(
            tour.title,
            favorite ? `${m.data.statusSpoken[tour.status]}, ${m.favorites.marked}` : m.data.statusSpoken[tour.status],
          )}
        >
          <StatusMark status={tour.status} tooltip className="h-2 w-2" />
          <span className="truncate font-medium">{tour.title}</span>
          {favorite && <StarIcon className="ml-auto h-2.5 w-2.5 shrink-0 text-glacier-600" />}
        </button>
      );
    },
    [setSelectedEventId, m, isFavorite],
  );

  // Create event map for O(1) lookup instead of O(n) search
  const eventMap = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);

  const selectedTour = useMemo(() => {
    if (!selectedEventId) {
      return null;
    }
    const event = eventMap.get(selectedEventId);
    if (!event) {
      return null;
    }
    return event.extendedProps.tour;
  }, [selectedEventId, eventMap]);

  return (
    <>
      <div
        ref={calendarContainerRef}
        className="uto-calendar relative p-4 focus:ring-2 focus:ring-offset-2 focus:ring-glacier-500 rounded"
        role="region"
        tabIndex={0}
        aria-label={m.calendar.regionLabel}
      >
        <FullCalendar
          ref={calendarRef}
          plugins={[classicThemePlugin, dayGridPlugin]}
          initialView="dayGridMonth"
          // v7 hides the toolbar by default; restore the v6 default layout
          headerToolbar={{ start: "title", end: "today prev,next" }}
          dayHeaderClass="bg-rock-50 text-xs font-semibold text-rock-700"
          dayCellClass={(info) => (info.isOther ? "bg-rock-50 opacity-50" : "hover:bg-rock-50")}
          dayCellTopInnerClass="text-xs text-rock-600"
          buttonClass="text-xs font-medium"
          initialDate={initialDate}
          events={events}
          locale={CALENDAR_LOCALES[locale]}
          eventContent={renderEventContent}
          height="auto"
          contentHeight="auto"
          eventClick={handleEventClick}
          fixedWeekCount={false}
          // Whole months from the first to the last tour. FullCalendar's range end is
          // exclusive, so it is the 1st of the month after the last tour; the last day
          // of the month itself would otherwise be cut off.
          validRange={{
            start: minDate ? new Date(minDate.getFullYear(), minDate.getMonth(), 1) : undefined,
            end: maxDate ? new Date(maxDate.getFullYear(), maxDate.getMonth() + 1, 1) : undefined,
          }}
          displayEventTime={false}
          displayEventEnd={false}
          eventDisplay="block"
        />
      </div>

      {selectedTour && selectedEventId && (
        <TourTooltip tour={selectedTour} anchorRef={eventAnchorRef} onClose={() => setSelectedEventId(null)} />
      )}
    </>
  );
}
