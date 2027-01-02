/**
 * Placeholders shown while content loads, shaped like the real layout so the page
 * doesn't jump when it arrives. They are decorative (aria-hidden): the loading state
 * is announced by the live region in HomeClient or by the surrounding element.
 * The pulse stops for people who prefer reduced motion (see globals.css).
 */

/** A placeholder block; size and shape come from className, color from tone. */
function Bone({ className = "", tone = "bg-rock-200" }: { className?: string; tone?: string }) {
  return <span className={`block animate-pulse rounded ${tone} ${className}`} />;
}

/** Chips per row, like the "Tourenart" and "Wochentag" rows shown before "Erweiterte Filter". */
const FILTER_ROWS = [4, 7] as const;
/** Rows per date group, so the skeleton has the table's rhythm of group headers and tours. */
const DATE_GROUPS = [2, 3, 1, 2] as const;
/** Title widths, varied so the placeholder doesn't look like a grid of identical bars. */
const TITLE_WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-5/6", "w-2/5", "w-3/5", "w-1/2", "w-3/4"] as const;

/** The view tabs, results header, filter rows and table, as on the loaded home page. */
export function ToursSkeleton() {
  let row = 0;
  return (
    <div aria-hidden="true" data-testid="tours-skeleton">
      <Bone className="h-8 w-full sm:w-48 mb-4 rounded-md" />
      <div className="bg-surface rounded-lg shadow-sm border border-rock-200">
        <div className="border-b border-rock-200">
          <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <Bone className="h-6 w-20" />
            <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-12">
              <Bone className="h-4 w-16" />
              <Bone className="h-4 w-40" />
            </div>
          </div>
          <div className="border-t border-rock-100 bg-rock-50/60 px-6 py-4 flex flex-col gap-4">
            {FILTER_ROWS.map((chips, i) => (
              <div key={i} className="grid grid-cols-1 sm:grid-cols-[130px_1fr] gap-y-1.5 gap-x-4 items-start">
                <Bone className="h-3 w-16 sm:mt-1.5" />
                <div className="flex gap-1.5 overflow-hidden px-1 py-1">
                  {Array.from({ length: chips }, (_, j) => (
                    <Bone key={j} className="h-8 w-16 shrink-0 rounded-full sm:h-6" />
                  ))}
                </div>
              </div>
            ))}
            <div className="border-t border-rock-100 pt-4">
              <Bone className="h-5 w-32" />
            </div>
          </div>
        </div>
        <hr className="border-t-2 border-rock-200 m-0" />
        <div className="hidden sm:flex gap-6 bg-rock-50 border-b border-rock-200 px-4 py-3.5">
          {["w-10", "w-8", "w-12", "w-10", "w-20", "w-14", "w-24", "w-16"].map((w, i) => (
            <Bone key={i} className={`h-3.5 ${w}`} />
          ))}
        </div>
        {DATE_GROUPS.map((rows, g) => (
          <div key={g}>
            <div className="bg-rock-100 border-t-2 border-rock-300 px-4 py-2.5">
              <Bone className="h-4 w-56 max-w-full" />
            </div>
            {Array.from({ length: rows }, () => {
              const width = TITLE_WIDTHS[row++ % TITLE_WIDTHS.length];
              return (
                <div key={row} className="flex items-center gap-6 border-b border-rock-100 px-4 py-3 sm:py-3.5">
                  <Bone className="hidden sm:block h-3 w-3 shrink-0 rounded-full" />
                  <Bone className="hidden sm:block h-4 w-8 shrink-0" />
                  <Bone className="hidden sm:block h-4 w-12 shrink-0" />
                  <Bone className="hidden sm:block h-4 w-14 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <Bone className={`h-4 ${width}`} />
                  </div>
                  <Bone className="hidden sm:block h-4 w-24 shrink-0" />
                  {/* Phones: the 44px expand button. Wider screens: the "Kal." export button. */}
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center sm:h-6 sm:w-14">
                    <Bone className="h-4 w-4 sm:h-6 sm:w-14" />
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A month grid with a toolbar, as shown by the calendar view. */
export function CalendarSkeleton() {
  return (
    <div aria-hidden="true" data-testid="calendar-skeleton" className="p-4">
      {/* FullCalendar puts the title above the buttons on phones. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
        <Bone className="h-8 w-48" />
        <div className="flex gap-2">
          <Bone className="h-9 w-16 rounded-md" />
          <Bone className="h-9 w-20 rounded-md" />
        </div>
      </div>
      <div className="grid grid-cols-7 gap-px rounded border border-rock-200 bg-rock-200 overflow-hidden">
        {Array.from({ length: 7 }, (_, i) => (
          <div key={`h${i}`} className="bg-rock-50 px-1 py-2">
            <Bone className="h-3 w-6 mx-auto" />
          </div>
        ))}
        {Array.from({ length: 35 }, (_, i) => (
          <div key={i} className="bg-surface h-10 sm:h-36 p-1">
            <Bone className="h-3 w-4 ml-auto" />
            {i % 4 === 1 && <Bone className="h-3 w-full mt-2" tone="bg-glacier-100" />}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Placeholder row, the size of one export menu entry (px-3 py-2 around a 16px text line). */
function MenuRowBone({ width }: { width: string }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2">
      <Bone className="h-3.5 w-3.5 shrink-0" />
      <span className="flex h-4 items-center">
        <Bone className={`h-3 ${width}`} />
      </span>
    </div>
  );
}

/**
 * The calendar export menu as it usually loads: "Google Kalender: Tour" and
 * "Google Kalender: Anmeldung", a separator, "Als .ics herunterladen". Same rows and
 * heights as the loaded menu, so it doesn't jump when the details arrive. (Without a
 * registration date the Anmeldung entry is left out, and the menu shrinks by one row.)
 */
export function MenuSkeleton() {
  return (
    <div aria-hidden="true">
      <MenuRowBone width="w-32" />
      <MenuRowBone width="w-40" />
      <div className="border-t border-rock-100 my-1" />
      <MenuRowBone width="w-32" />
    </div>
  );
}
