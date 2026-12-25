// Generates the contour lines in the header and the link previews:
//   src/app/components/topo-contours.json (see TopoLines.tsx)
// The lines are cut from a height model, so they never cross, as on a real map. The same
// settings always give the same lines. To change the terrain, edit the settings below,
// run this, then `npm run generate-og-image`.
// Run with: npm run generate-contour-lines

import { contours } from "d3-contour";
import { writeFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";

const OUT_FILE = resolve(dirname(fileURLToPath(import.meta.url)), "../src/app/components/topo-contours.json");

// --- Settings ---

/** Another seed gives other slopes around the same ridge. */
const SEED = 1;
/** Height between two lines. Smaller: more lines, larger file. */
const INTERVAL = 0.085;
/** Every fifth line is an index contour, drawn heavier. */
const INDEX_EVERY = 5;
/** The ridge as [x, y, height]: from the valley on the left over two summits (0.86 and 1). */
const RIDGE = [
  [190, 150, 0.25],
  [290, 96, 0.5],
  [372, 58, 0.86],
  [440, 74, 0.66],
  [505, 40, 1],
  [585, 66, 0.7],
  [680, 20, 0.8],
];
/** The area drawn: the header shows 0–600 × 0–120, the link previews 345–535 × -22–144. */
const AREA = { left: 20, right: 642, top: -32, bottom: 152 };
/** Distance between two sampled heights. */
const CELL = 2;
/** Distance between two points of a line. Larger: smoother, smaller file. */
const POINT_SPACING = 16;
/** Shorter lines are left out: they look like specks. */
const MIN_LENGTH = { closed: 30, open: 24 };

// --- Height model ---

const lerp = (a, b, t) => a + (b - a) * t;

/** Gradient (Perlin) noise, about -0.7 to 0.7, repeatable for a seed. */
function createNoise(seed) {
  let state = seed;
  const angles = Array.from({ length: 256 * 256 }, () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return (state / 2 ** 32) * Math.PI * 2;
  });
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const corner = (i, j) => {
      const angle = angles[((i & 255) << 8) | (j & 255)];
      return Math.cos(angle) * (x - i) + Math.sin(angle) * (y - j);
    };
    const u = fade(x - x0);
    const v = fade(y - y0);
    return lerp(lerp(corner(x0, y0), corner(x0 + 1, y0), u), lerp(corner(x0, y0 + 1), corner(x0 + 1, y0 + 1), u), v);
  };
}

const noise = createNoise(SEED);
const warp = createNoise(SEED + 99);

/** Height of one ridge segment at a point: falls off with the distance to the segment. */
function segmentHeight([x1, y1, h1], [x2, y2, h2], x, y) {
  const lengthSquared = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / lengthSquared));
  const distance = Math.hypot(x - x1 - t * (x2 - x1), y - y1 - t * (y2 - y1));
  const smooth = t * t * (3 - 2 * t);
  return h1 + (h2 - h1) * smooth - Math.sqrt(distance * distance + 90) / 135;
}

function height(x, y) {
  // Bend the coordinates, so that the ridge isn't made of straight pieces.
  const wx = x + 26 * warp(x / 110, y / 110);
  const wy = y + 26 * warp(x / 110 + 40, y / 110 + 17);
  // Smooth maximum of the segments, so that they join without a crease.
  const sharpness = 14;
  const sum = RIDGE.slice(1).reduce(
    (total, end, i) => total + Math.exp(sharpness * segmentHeight(RIDGE[i], end, wx, wy)),
    0,
  );
  const ridge = Math.log(sum) / sharpness;
  const spurs = 1 - Math.sqrt((noise(wx / 95, wy / 95) * 2.4) ** 2 + 0.05);
  return ridge * 1.15 + 0.15 * spurs + 0.16 * noise(x / 75 + 3, y / 75);
}

// --- Lines ---

const distanceBetween = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const isOnEdge = ([x, y]) =>
  x <= AREA.left + 0.01 || x >= AREA.right - 0.01 || y <= AREA.top + 0.01 || y >= AREA.bottom - 0.01;

/** d3-contour closes every ring along the edge of the area. Cut those parts out. */
function splitAtEdge(ring) {
  const start = ring.findIndex(isOnEdge);
  if (start < 0) {
    return [{ closed: true, points: ring }];
  }
  const lines = [];
  let points = [];
  for (let i = 1; i <= ring.length; i++) {
    const point = ring[(start + i) % ring.length];
    if (!isOnEdge(point)) {
      points.push(point);
      continue;
    }
    if (points.length > 3) {
      lines.push({ closed: false, points });
    }
    points = [];
  }
  return lines;
}

/** The same line with evenly spaced points, or null if it is too short to draw. */
function resample({ closed, points }) {
  const source = closed ? [...points, points[0]] : points;
  const openLength = points.slice(1).reduce((total, point, i) => total + distanceBetween(points[i], point), 0);
  if (openLength < (closed ? MIN_LENGTH.closed : MIN_LENGTH.open)) {
    return null;
  }
  const lengthTo = [0];
  for (let i = 1; i < source.length; i++) {
    lengthTo.push(lengthTo[i - 1] + distanceBetween(source[i - 1], source[i]));
  }
  const count = Math.max(6, Math.round(openLength / POINT_SPACING));
  const result = [];
  let i = 0;
  for (let n = 0; n < (closed ? count : count + 1); n++) {
    const target = (lengthTo.at(-1) * n) / count;
    while (i < lengthTo.length - 2 && lengthTo[i + 1] < target) {
      i++;
    }
    const t = (target - lengthTo[i]) / (lengthTo[i + 1] - lengthTo[i] || 1);
    result.push([lerp(source[i][0], source[i + 1][0], t), lerp(source[i][1], source[i + 1][1], t)]);
  }
  return { closed, points: result };
}

const round = (value) => Math.round(value * 10) / 10;

/** Numbers of a path command, as short as SVG allows: "1.5-.3 2". */
function formatNumbers(values) {
  return values
    .map((value) => String(round(value)).replace(/^(-?)0\./, "$1."))
    .reduce((path, value) => path + (path && !value.startsWith("-") ? " " : "") + value, "");
}

/** SVG path of a smooth curve through the points (Catmull-Rom, as relative Béziers). */
function toPath({ closed, points }) {
  const at = (i) =>
    closed ? points[(i + points.length) % points.length] : points[Math.max(0, Math.min(points.length - 1, i))];
  let x = round(points[0][0]);
  let y = round(points[0][1]);
  let path = `M${x} ${y}`;
  for (let i = 0; i < (closed ? points.length : points.length - 1); i++) {
    const [before, from, to, after] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const endX = round(to[0]);
    const endY = round(to[1]);
    const rest = [to[0] - (after[0] - from[0]) / 6 - x, to[1] - (after[1] - from[1]) / 6 - y, endX - x, endY - y];
    // "s" mirrors the previous control point, which is what the curve needs there.
    path +=
      i === 0
        ? `c${formatNumbers([(to[0] - before[0]) / 6, (to[1] - before[1]) / 6, ...rest])}`
        : `s${formatNumbers(rest)}`;
    x = endX;
    y = endY;
  }
  return closed ? `${path}Z` : path;
}

const columns = (AREA.right - AREA.left) / CELL + 1;
const rows = (AREA.bottom - AREA.top) / CELL + 1;
const heights = Array.from({ length: columns * rows }, (_, i) =>
  height(AREA.left + (i % columns) * CELL, AREA.top + Math.floor(i / columns) * CELL),
);
const highest = Math.max(...heights);

const lines = [];
for (let level = Math.ceil(Math.min(...heights) / INTERVAL); level * INTERVAL < highest; level++) {
  const [contour] = contours()
    .size([columns, rows])
    .thresholds([level * INTERVAL])(heights);
  const d = contour.coordinates
    .flat()
    // d3-contour repeats the first point at the end, and puts samples at the center of a cell.
    .map((ring) => ring.slice(0, -1).map(([x, y]) => [AREA.left + (x - 0.5) * CELL, AREA.top + (y - 0.5) * CELL]))
    .flatMap(splitAtEdge)
    .map(resample)
    .filter((line) => line !== null)
    .map(toPath)
    .join("");
  if (d) {
    lines.push({ index: level % INDEX_EVERY === 0, d });
  }
}

writeFileSync(OUT_FILE, `${JSON.stringify(lines, null, 2)}\n`);
// eslint-disable-next-line no-console -- this is a CLI script; the summary is its output
console.log(`Written: ${OUT_FILE} (${lines.length} heights)`);
