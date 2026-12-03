import { BrandHeader, HomeLink } from "@/app/components/BrandHeader";
import { LanguageSuggestion } from "@/app/components/LanguageSuggestion";
import { TableView } from "@/app/components/TableView";
import { languageAlternates, pageMetadata } from "@/app/seo";
import { TABLE_ROWS_PER_PAGE } from "@/lib/constants";
import { getMessages, localePath, otherLocale, type Locale } from "@/lib/i18n";
import { findTourTypePage, type TourTypePage } from "@/lib/tour-type-pages";
import type { Tour } from "@/lib/types";
import { encodeList } from "@/lib/url-list";
import { getUpcomingCachedTours } from "@/server/upcoming-tours";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

/** The tour type page for a slug; a 404 for unknown slugs. */
function tourTypePageFor(slug: string): TourTypePage {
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

/**
 * Title, description and canonical URL of a tour type page. The German pages have their
 * own preview images (opengraph-image.tsx next to the route); the English ones use the
 * site's image for now.
 */
export function tourTypeMetadata(locale: Locale, slug: string): Metadata {
  const page = tourTypePageFor(slug);
  const m = getMessages(locale);
  const { name, intro } = m.data.tourTypePage(page.slug);
  return pageMetadata({
    locale,
    path: localePath(locale, `/touren/${page.slug}`),
    title: m.tourTypePage.heading(name),
    description: m.meta.tourTypeDescription(intro),
    ownPreviewImage: locale === "de",
    languages: languageAlternates(`/touren/${page.slug}`),
  });
}

/** A tour type page ("/touren/skitouren", "/en/touren/skitouren"), in one language. */
export async function TourTypeView({ locale, slug }: { locale: Locale; slug: string }) {
  const page = tourTypePageFor(slug);
  const tours = toursOf(await getUpcomingCachedTours(), page);
  // Same URL format as the app's own filter links (see serializeFilters).
  const appLink = localePath(locale, `/?${new URLSearchParams({ types: encodeList(page.types) })}`);
  const m = getMessages(locale);
  const { name, intro } = m.data.tourTypePage(page.slug);

  return (
    <div className="flex-1">
      <BrandHeader languageHref={localePath(otherLocale(locale), `/touren/${page.slug}`)}>
        <p className="mb-2">
          <HomeLink locale={locale} />
        </p>
        <h1 className="text-2xl font-bold tracking-tight">{m.tourTypePage.heading(name)}</h1>
        <p className="mt-1 text-sm text-ink-muted max-w-[70ch]">{intro}</p>
      </BrandHeader>
      {locale === "de" && <LanguageSuggestion href={localePath("en", `/touren/${page.slug}`)} />}
      <main id="main-content" className="max-w-7xl mx-auto px-4 py-6 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h2 className="text-lg font-semibold text-rock-800">{m.tourTypePage.count(tours.length)}</h2>
          <Link
            href={appLink}
            className="inline-block self-start rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glacier-600"
          >
            {m.tourTypePage.openInFinder}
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
            {m.tourTypePage.emptyBefore(name)}
            <Link
              href={localePath(locale, `/?${new URLSearchParams({ types: encodeList(page.types), showPast: "true" })}`)}
              className="text-glacier-600 underline underline-offset-2"
            >
              {m.tourTypePage.emptyLink}
            </Link>
            {m.tourTypePage.emptyAfter}
          </p>
        )}
        <p className="text-xs text-rock-500 mt-4">{m.tourTypePage.source}</p>
      </main>
    </div>
  );
}
