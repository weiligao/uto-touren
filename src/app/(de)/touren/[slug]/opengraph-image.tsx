import contours from "@/app/components/topo-contours.json";
import { findTourTypePage, TOUR_TYPE_PAGES } from "@/lib/tour-type-pages";
import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";

// Preview image for links to a tour type page, e.g. "Skitouren der SAC-Sektion Uto".
// Same look as public/og-image.png (scripts/generate-og-image.mjs): map ink, contour
// lines, the blaze mark. Rendered at build time, once per tour type.

export const alt = "Tourenart der SAC-Sektion Uto auf UtoTouren";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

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

export function generateStaticParams() {
  return TOUR_TYPE_PAGES.map((page) => ({ slug: page.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const page = findTourTypePage((await params).slug);
  if (!page) {
    notFound();
  }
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
      {}
      <img
        src={dataUri(CONTOURS_SVG)}
        width={720}
        height={710}
        style={{ position: "absolute", right: -80, top: -40 }}
        alt=""
      />
      <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, color: PAPER_MUTED }}>
        {}
        <img src={dataUri(MARK_SVG)} width={56} height={47} alt="" />
        UtoTouren
      </div>
      <div style={{ marginTop: 48, fontSize: 104, fontWeight: 700, letterSpacing: -2, lineHeight: 1 }}>{page.name}</div>
      <div style={{ marginTop: 20, fontSize: 44, color: PAPER_MUTED }}>der SAC-Sektion Uto</div>
    </div>,
    size,
  );
}
