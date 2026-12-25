import contours from "./topo-contours.json";

/**
 * Contour lines of an imaginary slope rising to two summits, in the brown of the Swiss
 * national map. Purely decorative. Static path data (topo-contours.json, about 14 KB, 5 KB
 * compressed, also used by scripts/brand.mjs for the OG image): no request, no client
 * JavaScript. The lines were computed from a height model, so they never cross; keep that
 * when changing them. Every fifth line is an index contour, drawn heavier, as on a real map.
 */
const CONTOURS: ReadonlyArray<{ index: boolean; d: string }> = contours;

export function TopoLines({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 600 120"
      preserveAspectRatio="xMaxYMid slice"
      className={`pointer-events-none text-contour ${className}`}
      fill="none"
      stroke="currentColor"
    >
      {CONTOURS.map(({ index, d }) => (
        <path
          key={d}
          d={d}
          strokeOpacity={index ? 0.55 : 0.32}
          strokeWidth={index ? 1.4 : 1}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}
