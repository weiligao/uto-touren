// Shared brand shapes and colours for the icon and OG image generators.
// The app itself uses the same values: src/app/globals.css (colours),
// src/app/components/LogoMark.tsx (mark) and src/app/components/topo-contours.json.

import { readFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

export const INK = "#18211f"; // rock-900
export const PAPER_MUTED = "#c5cdc9"; // rock-300
export const BLAZE = "#d0261c";
export const CONTOUR = "#b07a4f";

/** The mark in a 32×32 grid: a peak with the white-red-white trail blaze across it. */
export const MARK_PATHS = `<path d="M3 27L14 5L19 13L22 9.5L29 27Z" fill="#fff"/><path d="M9 15H24.2L26.2 20H6.5Z" fill="${BLAZE}"/>`;

/** The square app icon: the mark on an ink field. `radius` is in the 32-unit grid. */
export function iconSvg({ size, radius = 7 }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="${radius}" fill="${INK}"/>
  ${MARK_PATHS}
</svg>
`;
}

const contours = JSON.parse(readFileSync(resolve(__dirname, "../src/app/components/topo-contours.json"), "utf8"));

/** Contour lines as SVG paths in a 600×120 viewBox (see TopoLines.tsx). */
export function contourPaths(strokeScale = 1) {
  return contours
    .map(
      ({ index, d }) =>
        `<path d="${d}" fill="none" stroke="${CONTOUR}" stroke-opacity="${index ? 0.55 : 0.32}" stroke-width="${(index ? 1.4 : 1) * strokeScale}"/>`,
    )
    .join("");
}
