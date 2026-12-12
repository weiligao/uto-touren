import { tourTypePreview, tourTypePreviewParams } from "@/app/views/TourTypePreview";

// Open Graph preview of the tour type page (see views/TourTypePreview.tsx).
// Config exports are literals because Next reads them statically.

export const alt = "Tour type of SAC Section Uto on UtoTouren";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export const generateStaticParams = () => tourTypePreviewParams("en");

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  return tourTypePreview("en", (await params).slug);
}
