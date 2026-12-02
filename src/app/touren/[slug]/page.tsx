import { BrandHeader, HomeLink } from "@/app/components/BrandHeader";
import { TableView } from "@/app/components/TableView";
import { TABLE_ROWS_PER_PAGE } from "@/lib/constants";
import { pageMetadata } from "@/app/seo";
import { findTourTypePage, type TourTypePage } from "@/lib/tour-type-pages";
import type { Tour } from "@/lib/types";
import { encodeList } from "@/lib/url-list";
import { getUpcomingCachedTours } from "@/server/upcoming-tours";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

// Render on every request, like the home page, so the listed tours are current.
export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

async function pageFor(props: Props): Promise<TourTypePage> {
  const { slug } = await props.params;
  const page = findTourTypePage(slug);
  if (!page) {
    notFound();
  }
  return page;
}

function toursOf(tours: Tour[], page: TourTypePage): Tour[] {
  const types = new Set(page.types);
  return tours
    .filter((tour) => types.has(tour.tour_type))
    .sort((a, b) => a.start_date.localeCompare(b.start_date) || a.title.localeCompare(b.title));
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const page = await pageFor(props);
  return pageMetadata({
    path: `/touren/${page.slug}`,
    title: `${page.name} der SAC-Sektion Uto`,
    description: `${page.intro} Mit Datum, Schwierigkeit und Status, zum Filtern und Exportieren in den Kalender.`,
    ownPreviewImage: true,
  });
}

export default async function TourTypePageView(props: Props) {
  const page = await pageFor(props);
  const tours = toursOf(await getUpcomingCachedTours(), page);
  // Same URL format as the app's own filter links (see serializeFilters).
  const appLink = `/?${new URLSearchParams({ types: encodeList(page.types) })}`;

  return (
    <div className="flex-1">
      <BrandHeader>
        <p className="mb-2">
          <HomeLink />
        </p>
        <h1 className="text-2xl font-bold tracking-tight">{page.name} der SAC-Sektion Uto</h1>
        <p className="mt-1 text-sm text-ink-muted max-w-[70ch]">{page.intro}</p>
      </BrandHeader>
      <main id="main-content" className="max-w-7xl mx-auto px-4 py-6 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h2 className="text-lg font-semibold text-rock-800">
            {tours.length === 1 ? "1 ausgeschriebene Tour" : `${tours.length} ausgeschriebene Touren`}
          </h2>
          <Link
            href={appLink}
            className="inline-block self-start rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glacier-600"
          >
            Im Tourenfinder filtern und exportieren
          </Link>
        </div>
        {tours.length > 0 ? (
          <div className="bg-surface rounded-lg border border-rock-200 overflow-hidden">
            {/* overflow-hidden keeps the table's square header and row backgrounds inside the
                rounded corners. Safe here: the export menus open inside the table's own
                scroll container, which clips them anyway. All upcoming tours are on one
                page, so the HTML lists every tour, as before. */}
            <TableView
              tours={tours}
              totalCount={tours.length}
              pageSize={Math.max(tours.length, TABLE_ROWS_PER_PAGE)}
              showType={page.types.length > 1}
            />
          </div>
        ) : (
          <p className="bg-surface rounded-lg border border-rock-200 px-4 py-8 text-center text-sm text-rock-600">
            Zurzeit sind keine {page.name} ausgeschrieben. Vergangene Touren finden Sie im{" "}
            <Link
              href={`/?${new URLSearchParams({ types: encodeList(page.types), showPast: "true" })}`}
              className="text-glacier-600 underline underline-offset-2"
            >
              Tourenfinder
            </Link>
            .
          </p>
        )}
        <p className="text-xs text-rock-500 mt-4">
          Daten von sac-uto.ch, täglich aktualisiert. Anmeldung über den Link zur Tour auf sac-uto.ch.
        </p>
      </main>
    </div>
  );
}
