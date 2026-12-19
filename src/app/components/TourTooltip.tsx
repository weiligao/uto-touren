"use client";

import { EVENT_TYPE_KURS, EVENT_TYPE_TOUR } from "@/lib/constants";
import { formatGroups, orUnknown } from "@/lib/i18n";
import { useMessages } from "./LocaleProvider";
import { StatusMark } from "@/app/components/StatusMark";
import type { Tour } from "@/lib/types";
import { isKurs } from "@/lib/utils";
import type { RefObject } from "react";
import { useEffect, useId, useRef, useState } from "react";
import { FavoriteButton } from "./FavoriteButton";
import { FavoritesNotice } from "./FavoritesNotice";
import { CalendarExportButtons } from "./IcsButton";
import { TourTitle } from "./TourTitle";

// Layout of the tour details popover shown when a calendar entry is opened.
const TOOLTIP_WIDTH = 256; // w-64
const TOOLTIP_APPROX_HEIGHT = 420;
const VIEWPORT_MARGIN = 8;
const MOBILE_BREAKPOINT = 640;
const POSITION_UPDATE_DELAY_MS = 0;

/** Details of one tour, shown as a dialog anchored to its calendar entry. */
export function TourTooltip({
  tour,
  anchorRef,
  onClose,
}: {
  tour: Tour;
  anchorRef: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const m = useMessages();
  const titleId = useId();
  const detailsId = useId();
  const [dialogStyle, setDialogStyle] = useState<{
    top: number;
    left?: number;
    right?: number;
    width?: number;
    transform?: string;
  } | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Keep position current as the user scrolls or resizes the viewport.
  // Throttled to one update per animation frame to avoid forcing layout
  // on every scroll event (which triggers getBoundingClientRect + setState).
  // Position tooltip and manage focus/click-outside in one consolidated effect
  useEffect(() => {
    function updatePosition() {
      if (!anchorRef.current) {
        return;
      }
      const rect = anchorRef.current.getBoundingClientRect();
      const above = rect.top - TOOLTIP_APPROX_HEIGHT > VIEWPORT_MARGIN;
      const top = above ? rect.top - 8 : rect.bottom + 8;
      if (window.innerWidth < MOBILE_BREAKPOINT) {
        setDialogStyle({ top, left: 12, right: 12, transform: above ? "translateY(-100%)" : "none" });
      } else {
        const rawLeft = rect.left + rect.width / 2;
        const clampedLeft = Math.min(
          Math.max(rawLeft, TOOLTIP_WIDTH / 2 + VIEWPORT_MARGIN),
          window.innerWidth - TOOLTIP_WIDTH / 2 - VIEWPORT_MARGIN,
        );
        setDialogStyle({
          top,
          left: clampedLeft,
          width: TOOLTIP_WIDTH,
          transform: `translate(-50%, ${above ? "-100%" : "0"})`,
        });
      }
    }

    // Position update: RAF-throttled on scroll/resize
    let rafId: number | null = null;
    function onScrollOrResize() {
      if (rafId !== null) {
        return;
      }
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updatePosition();
      });
    }

    // Outside-click handler: close when clicking outside both anchor and dialog
    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      const path = e.composedPath();
      const insideAnchor = path.some((el: EventTarget) => el === anchorRef.current);
      const insideDialog = path.some((el: EventTarget) => el === dialogRef.current);
      if (!insideAnchor && !insideDialog) {
        onClose();
      }
    };

    // Set initial position
    updatePosition();
    const timeoutId = setTimeout(updatePosition, POSITION_UPDATE_DELAY_MS);

    // Attach listeners
    window.addEventListener("resize", onScrollOrResize);
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);

    // Cleanup
    return () => {
      clearTimeout(timeoutId);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
      window.removeEventListener("resize", onScrollOrResize);
      window.removeEventListener("scroll", onScrollOrResize);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [anchorRef, onClose]);

  // Return focus to whatever opened the dialog when it closes. This lives in its own
  // effect: in the effect above, the cleanup also ran whenever onClose changed identity,
  // pulling focus out of the open dialog.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    return () => {
      if (opener && opener !== document.body) {
        opener.focus();
      }
    };
  }, []);

  // Move focus into the dialog once it has rendered. It renders nothing until it has
  // been positioned, so focusing in the effect above was too early: the close button
  // didn't exist yet, focus stayed outside, and Escape (handled on the dialog) did
  // nothing, e.g. after a tap on a phone.
  const hasFocusedRef = useRef(false);
  useEffect(() => {
    if (dialogStyle && !hasFocusedRef.current) {
      hasFocusedRef.current = true;
      closeButtonRef.current?.focus();
    }
  }, [dialogStyle]);

  // Escape closes the dialog wherever focus is, as a safety net for the above.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Skip an Escape something inside already handled, e.g. closing the export menu.
      if (e.key === "Escape" && !e.defaultPrevented) {
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  if (!dialogStyle) {
    return null;
  }

  return (
    // A modal dialog handles its own keys (focus trap on Tab), per the WAI-ARIA dialog pattern.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={detailsId}
      onKeyDown={(e) => {
        if (e.key === "Tab" && dialogRef.current) {
          const focusable = Array.from(
            dialogRef.current.querySelectorAll<HTMLElement>(
              'a[href]:not([tabindex="-1"]), button:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])',
            ),
          );
          const first = focusable[0];
          const last = focusable.at(-1);
          if (!first || !last) {
            return;
          }
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }}
      className="fixed z-50 bg-surface border border-rock-200 rounded-lg p-3 shadow-lg"
      style={dialogStyle}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <p id={titleId} className="font-semibold text-sm text-rock-900">
          <TourTitle title={tour.title} url={tour.detail_url} />
        </p>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          className="shrink-0 p-0.5 rounded text-rock-500 hover:text-rock-700 cursor-pointer"
          aria-label={m.common.close}
        >
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <dl id={detailsId} className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
        <div>
          <dt className="font-medium text-rock-500">{m.table.columns.status}</dt>
          <dd className="flex items-center gap-1.5 text-rock-800">
            <StatusMark status={tour.status} />
            {m.data.status[tour.status]}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-rock-500">{m.table.columns.type}</dt>
          <dd className="text-rock-800">{tour.tour_type ? m.data.tourType(tour.tour_type) : m.common.unknown}</dd>
        </div>
        <div>
          <dt className="font-medium text-rock-500">{m.table.columns.eventType}</dt>
          <dd className="text-rock-800">
            {m.data.eventType(isKurs(tour.difficulty) ? EVENT_TYPE_KURS : EVENT_TYPE_TOUR)}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-rock-500">{m.table.columns.duration}</dt>
          <dd className="text-rock-800">{m.data.duration(tour.duration_days)}</dd>
        </div>
        <div>
          <dt className="font-medium text-rock-500">{m.table.columns.difficulty}</dt>
          <dd className="text-rock-800">{orUnknown(m, tour.difficulty)}</dd>
        </div>
        <div>
          <dt className="font-medium text-rock-500">{m.table.columns.group}</dt>
          <dd className="text-rock-800">{formatGroups(m, tour.group)}</dd>
        </div>
        <div>
          <dt className="font-medium text-rock-500">{m.table.columns.leader}</dt>
          <dd className="text-rock-800">{orUnknown(m, tour.leader)}</dd>
        </div>
      </dl>
      <FavoritesNotice scope="dialog" />
      {/* Equal columns; the calendar button takes the whole row when a tour can't be a favorite. */}
      <div className="mt-3 grid grid-flow-col auto-cols-fr gap-2">
        <FavoriteButton tour={tour} scope="dialog" labeled />
        <CalendarExportButtons tour={tour} onAfterDownload={onClose} fullWidth />
      </div>
    </div>
  );
}
