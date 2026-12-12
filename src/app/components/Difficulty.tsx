import { orUnknown } from "@/lib/i18n";
import { trailMarking, type TrailMarking } from "@/lib/trail-marking";
import { useMessages } from "./LocaleProvider";

/** Colours of the Swiss trail signs. */
const SIGN_YELLOW = "#f5c400";
const SIGN_RED = "#d0261c"; // the "blaze" red of the logo: the same marking
const SIGN_BLUE = "#1d64b0";
/** Outline, so the white bands stay visible on white (rock-500: 3:1+ on the surface in both modes). */
const OUTLINE = "var(--color-rock-500)";

function Marker({ marking }: { marking: TrailMarking }) {
  if (marking === "hiking_trail") {
    // The yellow diamond of a Wanderweg sign.
    return (
      <svg aria-hidden="true" viewBox="0 0 14 14" className="h-3.5 w-3.5 shrink-0">
        <path d="M7 1.2L12.8 7L7 12.8L1.2 7Z" fill={SIGN_YELLOW} stroke={OUTLINE} strokeWidth="1" />
      </svg>
    );
  }
  // A painted blaze: white, colour, white.
  const middle = marking === "mountain_hiking_trail" ? SIGN_RED : SIGN_BLUE;
  return (
    <svg aria-hidden="true" viewBox="0 0 16 12" className="h-3 w-4 shrink-0">
      <rect x="0.5" y="0.5" width="15" height="11" rx="1" fill="#fff" stroke={OUTLINE} strokeWidth="1" />
      <rect x="1" y="4.25" width="14" height="3.5" fill={middle} />
    </svg>
  );
}

/**
 * A tour's difficulty. Hiking grades (T1–T6) also show their Swiss trail marking; the
 * marking's name is spoken to screen readers, so its meaning doesn't rest on colour.
 */
export function Difficulty({ value }: { value: string }) {
  const m = useMessages();
  const marking = trailMarking(value);
  if (!marking) {
    return <>{orUnknown(m, value)}</>;
  }
  return (
    <span className="inline-flex items-center gap-1.5" title={m.data.trailMarking[marking]}>
      <Marker marking={marking} />
      {value}
      <span className="sr-only"> ({m.data.trailMarking[marking]})</span>
    </span>
  );
}
