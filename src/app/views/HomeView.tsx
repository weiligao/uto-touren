import HomeClient from "@/app/HomeClient";
import { BrandHeader } from "@/app/components/BrandHeader";
import { LanguageSuggestion } from "@/app/components/LanguageSuggestion";
import { LogoMark } from "@/app/components/LogoMark";
import { getMessages, localePath, otherLocale, type Locale } from "@/lib/i18n";
import { getUpcomingCachedTours } from "@/server/upcoming-tours";
import { Suspense } from "react";

/** The tour finder page, in one language ("/" and "/en"). */
export async function HomeView({ locale }: { locale: Locale }) {
  // The default view shows upcoming tours. Send only those, so the first render shows
  // the full default view without sending past tours the view hides anyway.
  const initialTours = await getUpcomingCachedTours();
  const m = getMessages(locale);

  return (
    <div className="flex-1">
      {/* Header rendered server-side: h1 and description are in the initial HTML
          for crawlers and LCP without requiring JavaScript. */}
      <BrandHeader languageHref={localePath(otherLocale(locale), "/")}>
        <h1 className="flex items-center gap-3 text-[1.75rem] font-bold leading-none tracking-tight">
          <LogoMark className="h-8 w-9" />
          UtoTouren
        </h1>
        <p className="mt-2 text-sm text-ink-muted max-w-[60ch]">{m.header.tagline}</p>
      </BrandHeader>
      {locale === "de" && <LanguageSuggestion href={localePath("en", "/")} />}
      {/* Suspense required because HomeClient uses useSearchParams. */}
      <Suspense>
        <HomeClient initialTours={initialTours} />
      </Suspense>
    </div>
  );
}
