import { FavoritesNotice } from "./FavoritesNotice";
import { Footer } from "@/app/components/Footer";
import { LocaleProvider } from "@/app/components/LocaleProvider";
import { siteJsonLd } from "@/app/seo";
import { getMessages, type Locale } from "@/lib/i18n";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import type { ReactNode } from "react";
import "@/app/globals.css";

// Designed for legibility at small sizes and for low-vision readers: suits a dense
// tour table read on a phone outdoors. Variable font, self-hosted by next/font.
// Next has no fallback metrics for this font yet, so the metric-matched fallback
// ("Atkinson Fallback") is declared in globals.css to avoid layout shift on swap.
const atkinson = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin", "latin-ext"],
  display: "swap",
  adjustFontFallback: false,
  fallback: ["Atkinson Fallback", "Arial", "sans-serif"],
});

/**
 * The <html> document of every page, in one language. Each language has its own root
 * layout (app/(de)/layout.tsx at "/", app/(en)/en/layout.tsx at "/en") rendering this,
 * so lang, the skip link and the footer match the page.
 */
export function RootDocument({ locale, children }: { locale: Locale; children: ReactNode }) {
  const messages = getMessages(locale);
  return (
    // suppressHydrationWarning: the theme script below may add data-theme to <html>
    // before React hydrates (this element only; children are still checked).
    <html lang={messages.intlLocale} className={`${atkinson.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Restores a stored light/dark choice before the first paint. Safe: a constant
            from src/lib/theme.ts, no user input. */}
        {/* eslint-disable-next-line react/no-danger */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/* JSON-LD must be raw script content. Safe: fixed data from src/app/seo.ts, and
            "<" is escaped so no value could ever close the script tag. */}
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd(locale)).replace(/</g, "\\u003c") }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded focus:bg-surface focus:text-glacier-700 focus:font-semibold focus:shadow-lg focus:outline-2 focus:outline-glacier-600"
        >
          {messages.common.skipToContent}
        </a>
        <LocaleProvider locale={locale}>
          {children}
          <Footer locale={locale} />
          <FavoritesNotice scope="page" />
        </LocaleProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
