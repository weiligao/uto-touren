import HomeClient from "@/app/HomeClient";
import { BrandHeader } from "@/app/components/BrandHeader";
import { LogoMark } from "@/app/components/LogoMark";
import { getUpcomingCachedTours } from "@/server/upcoming-tours";
import { DEFAULT_LOCALE, getMessages } from "@/lib/i18n";
import { Suspense } from "react";

// Render on every request. Without this, Next prerenders the page at build time and
// the tours in the initial HTML would be frozen until the next deploy.
export const dynamic = "force-dynamic";

export default async function Home() {
  // The default view shows upcoming tours. Send only those, so the first render shows
  // the full default view without sending past tours the view hides anyway.
  const initialTours = await getUpcomingCachedTours();
  const m = getMessages(DEFAULT_LOCALE);

  return (
    <div className="flex-1">
      {/* Header rendered server-side: h1 and description are in the initial HTML
          for crawlers and LCP without requiring JavaScript. */}
      <BrandHeader>
        <h1 className="flex items-center gap-3 text-[1.75rem] font-bold leading-none tracking-tight">
          <LogoMark className="h-8 w-9" />
          UtoTouren
        </h1>
        <p className="mt-2 text-sm text-ink-muted max-w-[60ch]">{m.header.tagline}</p>
      </BrandHeader>
      {/* Suspense required because HomeClient uses useSearchParams. */}
      <Suspense>
        <HomeClient initialTours={initialTours} />
      </Suspense>
    </div>
  );
}
