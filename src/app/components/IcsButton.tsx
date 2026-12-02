"use client";

import type { Tour, TourDetail } from "@/lib/types";
import { buildGoogleCalendarRegistrationUrl, buildGoogleCalendarUrl, generateIcs, icsFileName } from "@/lib/ics";
import type { Messages } from "@/lib/i18n";
import { placeMenu } from "@/lib/menu-position";
import { useMessages } from "./LocaleProvider";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { MenuSkeleton } from "./Skeletons";

type CalendarEntryMessages = Messages["calendarEntry"];

/** The tour's detail texts under their headings, in the order of `detailHeadings`. */
function buildDescription(labels: CalendarEntryMessages, detail: TourDetail | null): string | undefined {
  if (!detail) {
    return undefined;
  }
  const headings = Object.entries(labels.detailHeadings) as [keyof TourDetail, string][];
  const parts = headings.flatMap(([key, heading]) => {
    const val = detail[key];
    return val ? [`${heading}:\n${val}`] : [];
  });
  return parts.length > 0 ? parts.join("\n\n") : undefined;
}

/** Trigger a browser download of the tour's .ics file. */
function downloadIcs(labels: CalendarEntryMessages, tour: Tour, description?: string, registrationDate?: string): void {
  const content = generateIcs(labels, tour, description, registrationDate);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = icsFileName(tour.title);
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const BTN_BASE =
  "inline-flex items-center rounded-md text-xs font-medium text-glacier-600 bg-glacier-50 hover:bg-glacier-100 transition-colors cursor-pointer";

export function CalendarExportButtons({
  tour,
  onAfterDownload,
  compact = false,
  fullWidth = false,
}: {
  tour: Tour;
  onAfterDownload?: () => void;
  compact?: boolean;
  fullWidth?: boolean;
}) {
  const m = useMessages();
  const [open, setOpen] = useState(false);
  const [icsLoading, setIcsLoading] = useState(false);
  const [detail, setDetail] = useState<TourDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const buttonId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  // Shared in-flight fetch promise so every caller awaits the same request.
  const fetchPromiseRef = useRef<Promise<TourDetail | null>>(null);

  // Move focus into the first menu item when the menu is open and content is loaded.
  useEffect(() => {
    if (!open || detailLoading) {
      return;
    }
    const firstItem = menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]');
    firstItem?.focus();
  }, [open, detailLoading]);

  // Position the open menu in viewport coordinates (it is `position: fixed`), so no
  // scrolling ancestor can clip it: the tour table scrolls horizontally, which clipped
  // menus on its last rows. Runs before paint, again once the details have loaded (the
  // menu grows), and on any scroll or resize while open.
  useLayoutEffect(() => {
    const menu = menuRef.current;
    const trigger = triggerRef.current;
    if (!open || !menu || !trigger) {
      return;
    }
    const update = () => {
      // A transformed ancestor (e.g. the calendar's tour dialog) becomes the containing
      // block of a fixed element, so measure where top/left 0 actually lands.
      menu.style.top = "0px";
      menu.style.left = "0px";
      // Measure the menu's full height, not a cap left over from the last update. Lifting
      // the cap resets the menu's own scroll position, so keep it and put it back.
      const { scrollTop } = menu;
      menu.style.maxHeight = "";
      const origin = menu.getBoundingClientRect();
      const { top, left, maxHeight } = placeMenu({
        trigger: trigger.getBoundingClientRect(),
        menu: { width: origin.width, height: origin.height },
        viewport: { width: window.innerWidth, height: window.innerHeight },
      });
      menu.style.top = `${top - origin.top}px`;
      menu.style.left = `${left - origin.left}px`;
      menu.style.maxHeight = maxHeight === undefined ? "" : `${maxHeight}px`;
      menu.scrollTop = scrollTop;
    };
    update();
    let frame = 0;
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    // Capture phase: also catches scrolling inside the table's own scroll container. The
    // menu's own scrolling (when capped) doesn't move its trigger, so it is ignored.
    const onScroll = (e: Event) => {
      if (e.target instanceof Node && menu.contains(e.target)) {
        return;
      }
      schedule();
    };
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", schedule);
    };
  }, [open, detailLoading]);

  // Close on outside click / tap; Escape is handled on the menu div directly. The menu
  // stays in the DOM next to its button, so `contains` still covers it.
  useEffect(() => {
    if (!open) {
      return;
    }
    function onOutside(e: MouseEvent | TouchEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("touchstart", onOutside);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("touchstart", onOutside);
    };
  }, [open]);

  // Fetch detail data; returns the result so callers can await it directly.
  const loadDetail = useCallback((): Promise<TourDetail | null> => {
    if (detail !== null) {
      return Promise.resolve(detail);
    }
    if (fetchPromiseRef.current) {
      return fetchPromiseRef.current;
    }
    if (!tour.detail_url) {
      return Promise.resolve(null);
    }
    setDetailLoading(true);
    const promise = fetch(`/api/tour-detail?url=${encodeURIComponent(tour.detail_url)}`)
      .then((res) => (res.ok ? (res.json() as Promise<TourDetail>) : null))
      .catch(() => null)
      .then((d) => {
        setDetail(d);
        setDetailLoading(false);
        fetchPromiseRef.current = null;
        return d;
      });
    fetchPromiseRef.current = promise;
    return promise;
  }, [detail, tour.detail_url]);

  const handleToggle = useCallback(() => {
    if (open) {
      setOpen(false);
    } else {
      setOpen(true);
      void loadDetail();
    }
  }, [open, loadDetail]);

  const handleIcsDownload = useCallback(async () => {
    setOpen(false);
    setIcsLoading(true);
    try {
      // Awaits the same in-flight fetch that started when the dropdown opened.
      const d = await loadDetail();
      downloadIcs(m.calendarEntry, tour, buildDescription(m.calendarEntry, d), d?.registration_start ?? undefined);
      onAfterDownload?.();
    } finally {
      // Always re-enable the button, even if creating the file fails.
      setIcsLoading(false);
    }
  }, [loadDetail, tour, onAfterDownload, m]);

  const description = buildDescription(m.calendarEntry, detail);
  const googleTourUrl = buildGoogleCalendarUrl(m.calendarEntry, tour, description);
  const googleRegUrl = detail?.registration_start
    ? buildGoogleCalendarRegistrationUrl(m.calendarEntry, tour, detail.registration_start, description)
    : null;

  const sizeClass = compact ? "gap-1 px-2 py-1" : "gap-1.5 px-2 py-1.5";

  const buttonText = compact ? m.exportMenu.buttonShort : m.exportMenu.buttonLong;

  return (
    <div ref={containerRef} className={["relative", fullWidth ? "w-full mt-3" : ""].filter(Boolean).join(" ")}>
      <button
        ref={triggerRef}
        id={buttonId}
        type="button"
        onClick={handleToggle}
        disabled={icsLoading}
        aria-haspopup="menu"
        aria-expanded={open}
        // Starts with the visible text (WCAG 2.5.3 label in name), then says which tour.
        aria-label={
          icsLoading ? m.exportMenu.buttonLoadingLabel(buttonText) : m.exportMenu.buttonLabel(buttonText, tour.title)
        }
        title={icsLoading ? m.exportMenu.loadingTitle : m.exportMenu.buttonTitle}
        className={[
          BTN_BASE,
          sizeClass,
          fullWidth ? "w-full justify-center" : "",
          "disabled:opacity-60 disabled:cursor-wait",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {icsLoading ? (
          <svg aria-hidden="true" className="animate-spin h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : (
          <svg
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        )}
        {buttonText}
        {!icsLoading && (
          <svg
            aria-hidden="true"
            className={`h-3 w-3 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          tabIndex={-1}
          aria-labelledby={buttonId}
          aria-busy={detailLoading}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              // preventDefault marks the key as handled, so an enclosing dialog that listens
              // on document (where stopPropagation can't reach) stays open.
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
              triggerRef.current?.focus();
              return;
            }
            if (e.key === "Tab") {
              setOpen(false);
              // Don't preventDefault — let Tab/Shift+Tab move focus naturally
              // (the enclosing dialog's trap, if any, will still intercept it)
              return;
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Home" || e.key === "End") {
              e.preventDefault();
              const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
              if (items.length === 0) {
                return;
              }
              const currentIdx = items.indexOf(document.activeElement as HTMLElement);
              let nextIdx: number;
              if (e.key === "Home") {
                nextIdx = 0;
              } else if (e.key === "End") {
                nextIdx = items.length - 1;
              } else if (e.key === "ArrowDown") {
                nextIdx = (currentIdx + 1) % items.length;
              } else {
                nextIdx = (currentIdx - 1 + items.length) % items.length;
              }
              items[nextIdx]?.focus();
            }
          }}
          className="fixed z-50 overflow-y-auto min-w-56 rounded-md border border-rock-200 bg-surface shadow-lg py-1 text-xs"
        >
          {detailLoading ? (
            <>
              <MenuSkeleton />
              <span className="sr-only">{m.exportMenu.detailsLoading}</span>
            </>
          ) : (
            <>
              <a
                role="menuitem"
                tabIndex={-1}
                href={googleTourUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-rock-700 hover:bg-rock-50"
              >
                <svg
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-glacier-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                  />
                </svg>
                {m.exportMenu.googleTour}
                <span className="sr-only">{m.common.opensInNewTab}</span>
              </a>
              {googleRegUrl && (
                <a
                  role="menuitem"
                  tabIndex={-1}
                  href={googleRegUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-rock-700 hover:bg-rock-50"
                >
                  <svg
                    aria-hidden="true"
                    className="h-3.5 w-3.5 shrink-0 text-orange-500"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                    />
                  </svg>
                  {m.exportMenu.googleRegistration}
                  <span className="sr-only">{m.common.opensInNewTab}</span>
                </a>
              )}
              <div role="separator" className="border-t border-rock-100 my-1" />
              <button
                role="menuitem"
                tabIndex={-1}
                type="button"
                onClick={() => {
                  void handleIcsDownload();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-rock-700 hover:bg-rock-50"
              >
                <svg
                  aria-hidden="true"
                  className="h-3.5 w-3.5 shrink-0 text-rock-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                {m.exportMenu.downloadIcs}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
