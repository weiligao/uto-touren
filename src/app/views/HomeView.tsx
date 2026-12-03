import HomeClient from "@/app/HomeClient";
import { BrandHeader } from "@/app/components/BrandHeader";
import { LanguageSuggestion } from "@/app/components/LanguageSuggestion";
import { localePath, otherLocale, type Locale } from "@/lib/i18n";
import { getTotalTourCount } from "@/server/tours";
import { getUpcomingCachedTours } from "@/server/upcoming-tours";
import { Suspense } from "react";

/** The tour finder page, in one language ("/" and "/en"). */
export async function HomeView({ locale }: { locale: Locale }) {
  // The default view shows upcoming tours. Send only those, so the first render shows
  // the full default view without sending past tours the view hides anyway.
  // The total covers every year, so "x of y tours" counts all tours, not only the years loaded.
  const [initialTours, totalTourCount] = await Promise.all([getUpcomingCachedTours(), getTotalTourCount()]);

  return (
    <div className="flex-1">
      {/* Header rendered server-side: h1 and tagline are in the initial HTML
          for crawlers and LCP without requiring JavaScript. */}
      <BrandHeader isHome locale={locale} languageHref={localePath(otherLocale(locale), "/")} />
      <LanguageSuggestion href={localePath(otherLocale(locale), "/")} />
      {/* Suspense required because HomeClient uses useSearchParams. */}
      <Suspense>
        <HomeClient initialTours={initialTours} totalTourCount={totalTourCount} />
      </Suspense>
    </div>
  );
}
