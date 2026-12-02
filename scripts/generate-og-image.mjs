// Generates the OG image from the brand (scripts/brand.mjs):
//   public/og-image.png — 1200×630 landscape (Facebook, LinkedIn, Twitter/X, WhatsApp, etc.)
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

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <linearGradient id="fade" x1="0" x2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.6" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <mask id="m"><rect width="${W}" height="${H}" fill="url(#fade)"/></mask>
  </defs>
  <rect width="${W}" height="${H}" fill="${INK}"/>
  <g mask="url(#m)">
    <svg x="560" y="-40" width="720" height="710" viewBox="250 -20 380 160" preserveAspectRatio="none">${contourPaths(0.35)}</svg>
  </g>
  <g transform="translate(88,150) scale(4.4)"><g transform="translate(-3,-5)">${MARK_PATHS}</g></g>
  <text x="84" y="380" font-family="${FONT}" font-size="104" font-weight="700" fill="#fff" letter-spacing="-2">UtoTouren</text>
  <text x="88" y="450" font-family="${FONT}" font-size="34" fill="${PAPER_MUTED}">Touren und Kurse der SAC-Sektion Uto</text>
  <text x="88" y="496" font-family="${FONT}" font-size="34" fill="${PAPER_MUTED}">finden, filtern und in den Kalender übernehmen</text>
</svg>`;

const outPath = resolve(__dirname, "../public/og-image.png");
try {
  await sharp(Buffer.from(svg)).png().toFile(outPath);
  // eslint-disable-next-line no-console
  console.log(`Written: ${outPath}`);
} catch (err) {
  // eslint-disable-next-line no-console
  console.error("Failed to write og-image.png:", err.message);
  process.exit(1);
}
