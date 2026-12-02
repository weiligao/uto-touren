import { STATUS_ARIA_LABELS, STATUS_COLORS } from "@/lib/constants";
import type { TourStatus } from "@/lib/types";

const SHAPES: Record<TourStatus, React.ReactNode> = {
  open: <circle cx="6" cy="6" r="5" fill="currentColor" />,
  full_or_cancelled: (
    <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" fill="none" />
  ),
  not_yet_open: <circle cx="6" cy="6" r="4.2" stroke="currentColor" strokeWidth="1.8" fill="none" />,
  // A bar ("no value"), not a dashed ring: dashes blur into a solid ring at 8 px, which
  // made unknown look like not_yet_open, its same-coloured neighbour.
  unknown: <path d="M2 6h8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" fill="none" />,
};

/**
 * Tour status as a coloured shape: filled dot (open), cross (full or cancelled),
 * ring (not yet open), bar (unknown). The shape carries the meaning as well as
 * the colour, so the status can be told apart without colour vision (WCAG 1.4.1).
 * Decorative by default; pass `labelled` where no visible status text sits next to it.
 */
export function StatusMark({
  status,
  labelled = false,
  inverted = false,
  className = "h-2.5 w-2.5",
}: {
  status: TourStatus;
  labelled?: boolean;
  /** White mark, for use on a filled (active) chip. */
  inverted?: boolean;
  className?: string;
}) {
  const a11y = labelled
    ? ({ role: "img", "aria-label": STATUS_ARIA_LABELS[status] } as const)
    : ({ "aria-hidden": true } as const);
  return (
    <svg
      viewBox="0 0 12 12"
      {...a11y}
      className={`inline-block shrink-0 ${inverted ? "text-white" : STATUS_COLORS[status]} ${className}`}
    >
      {SHAPES[status]}
    </svg>
  );
}
