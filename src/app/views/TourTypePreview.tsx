import contours from "@/app/components/topo-contours.json";
import { getMessages, type Locale } from "@/lib/i18n";
import { findTourTypePage, TOUR_TYPE_PAGES, urlSlugOf } from "@/lib/tour-type-pages";
import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";

// Link preview image of a tour type page, e.g. "Skitouren / der SAC-Sektion Uto" or
// "Ski tours / of SAC Section Uto". Same look as public/og-image.png
// (scripts/generate-og-image.mjs): map ink, contour lines, the blaze mark. The route
// files (opengraph-image.tsx and twitter-image.tsx next to each language's tour type
// page) render it at build time, once per tour type and language.

const PREVIEW_SIZE = { width: 1200, height: 630 };

/** Brand colours, as in src/app/globals.css. */
const INK = "#18211f";
const PAPER_MUTED = "#c5cdc9";
const BLAZE = "#d0261c";
const CONTOUR = "#b07a4f";

const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="3 5 26 22"><path d="M3 27L14 5L19 13L22 9.5L29 27Z" fill="#fff"/><path d="M9 15H24.2L26.2 20H6.5Z" fill="${BLAZE}"/></svg>`;

/** The header's contour lines, stretched over the right side and fading out to the left. */
const CONTOURS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="710" viewBox="250 -20 380 160" preserveAspectRatio="none"><defs><linearGradient id="f" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.6" stop-color="#fff"/></linearGradient><mask id="m"><rect x="250" y="-20" width="380" height="160" fill="url(#f)"/></mask></defs><g mask="url(#m)">${contours
  .map(
    ({ index, d }) =>
      `<path d="${d}" fill="none" stroke="${CONTOUR}" stroke-opacity="${index ? 0.55 : 0.32}" stroke-width="${index ? 0.5 : 0.35}"/>`,
  )
  .join("")}</g></svg>`;

const dataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

/** One image per tour type, rendered at build time, keyed by the slug in the page's URL. */
export function tourTypePreviewParams(locale: Locale) {
  return TOUR_TYPE_PAGES.map((page) => ({ slug: urlSlugOf(locale, page) }));
}

/** The preview image of one tour type page, in one language, by the slug in its URL. */
export function tourTypePreview(locale: Locale, slug: string): ImageResponse {
  const page = findTourTypePage(locale, slug);
  if (!page) {
    notFound();
  }
  const m = getMessages(locale);
  const { name } = m.data.tourTypePage(page.slug);
  // Non-breaking spaces: the default next/og font draws an over-wide gap after a word
  // ending in "a" ("Via ferrata  tours") with plain spaces. Every name fits one line.
  const headline = name.replaceAll(" ", "\u00a0");
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "0 88px",
        background: INK,
        color: "#fff",
        position: "relative",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img> only */}
      <img
        src={dataUri(CONTOURS_SVG)}
        width={720}
        height={710}
        style={{ position: "absolute", right: -80, top: -40 }}
        alt=""
      />
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, color: PAPER_MUTED }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img> only */}
        <img src={dataUri(MARK_SVG)} width={56} height={47} alt="" />
        UtoTouren
      </div>
      <div style={{ marginTop: 48, fontSize: 104, fontWeight: 700, letterSpacing: -2, lineHeight: 1 }}>{headline}</div>
      <div style={{ marginTop: 20, fontSize: 44, color: PAPER_MUTED }}>{m.meta.previewSubtitle}</div>
    </div>,
    PREVIEW_SIZE,
  );
}
