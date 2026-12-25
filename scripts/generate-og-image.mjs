// Generates the site-wide link preview images from the brand (scripts/brand.mjs), one per
// language, 1200×630 landscape (Facebook, LinkedIn, Twitter/X, WhatsApp, etc.):
//   public/og-image.png    — German, for the German site
//   public/og-image-en.png — English, for /en (see meta.ogImage in src/lib/i18n)
// The layout echoes the app header: ink field, map contour lines, blaze mark, left-aligned text.
// Run with: npm run generate-og-image

import { dirname, resolve } from "path";
import sharp from "sharp";
import { fileURLToPath } from "url";
import { contourPaths, INK, MARK_PATHS, PAPER_MUTED } from "./brand.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));

const W = 1200;
const H = 630;
const FONT = "'Atkinson Hyperlegible Next', 'Helvetica Neue', Arial, sans-serif";

/** The tagline under the name, in two lines, per image. */
const IMAGES = [
  {
    file: "og-image.png",
    lines: ["Touren und Kurse der SAC-Sektion Uto", "finden, filtern und in den Kalender übernehmen"],
  },
  {
    file: "og-image-en.png",
    lines: ["Find and filter tours and courses of SAC Section Uto,", "and add them to your calendar"],
  },
];

// The fade starts where the contour lines do (x = 480 of 1200), so they have no hard edge. The
// viewBox has the same proportions as the area it fills: stretched contours look squashed.
const svg = (lines) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="fade" x1="0" x2="1">
      <stop offset="0.4" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.75" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <mask id="m"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask>
  </defs>
  <rect width="${W}" height="${H}" fill="${INK}"/>
  <g mask="url(#m)">
    <svg x="480" width="720" height="630" viewBox="345 -22 190 166.25">${contourPaths(0.4)}</svg>
  </g>
  <g transform="translate(88,150) scale(4.4)"><g transform="translate(-3,-5)">${MARK_PATHS}</g></g>
  <text x="84" y="380" font-family="${FONT}" font-size="104" font-weight="700" fill="#fff" letter-spacing="-2">UtoTouren</text>
  <text x="88" y="450" font-family="${FONT}" font-size="34" fill="${PAPER_MUTED}">${lines[0]}</text>
  <text x="88" y="496" font-family="${FONT}" font-size="34" fill="${PAPER_MUTED}">${lines[1]}</text>
</svg>`;

for (const { file, lines } of IMAGES) {
  const outPath = resolve(__dirname, `../public/${file}`);
  try {
    await sharp(Buffer.from(svg(lines)))
      .png()
      .toFile(outPath);
    // eslint-disable-next-line no-console
    console.log(`Written: ${outPath}`);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`Failed to write ${file}:`, err.message);
    process.exit(1);
  }
}
