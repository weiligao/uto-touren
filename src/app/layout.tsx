import { Footer } from "@/app/components/Footer";
import { APP_URL, SITE_OPEN_GRAPH } from "@/app/seo";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next } from "next/font/google";
import { LocaleProvider } from "@/app/components/LocaleProvider";
import { DEFAULT_LOCALE, getMessages } from "@/lib/i18n";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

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

export const viewport: Viewport = {
  themeColor: "#18211f",
};

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  alternates: {
    canonical: "/",
  },
  title: {
    default: "UtoTouren – Tourenprogramm der SAC-Sektion Uto",
    template: "%s — UtoTouren",
  },
  description:
    "Tourenprogramm der SAC-Sektion Uto: Touren und Kurse suchen, nach Jahr, Typ und Gruppe filtern und in Google Kalender oder als .ics-Datei exportieren.",
  keywords: [
    "SAC Uto",
    "SAC-Sektion Uto",
    "Touren",
    "Bergtouren",
    "Hochtour",
    "Skitour",
    "Klettern",
    "Wandern",
    "Alpen",
    "Kalender",
    "Google Kalender",
    "ics",
  ],
  openGraph: {
    ...SITE_OPEN_GRAPH,
    url: "/",
    title: "UtoTouren – Tourenprogramm der SAC-Sektion Uto",
    description:
      "Tourenprogramm der SAC-Sektion Uto: Touren und Kurse suchen, filtern und in Google Kalender oder als .ics exportieren.",
  },
  twitter: {
    card: "summary_large_image",
    title: "UtoTouren – Tourenprogramm der SAC-Sektion Uto",
    description:
      "Tourenprogramm der SAC-Sektion Uto: Touren und Kurse suchen, filtern und in Google Kalender oder als .ics exportieren.",
    images: ["/og-image.png"],
  },
  robots: { index: true, follow: true },
  verification: {
    google: "0xh-tgjalWjkz4wb8gMfLw-ANaYUs5C--K7yptojHNw",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "UtoTouren",
  url: APP_URL,
  description:
    "Touren und Kurse der SAC-Sektion Uto suchen, filtern und in Google Kalender oder als .ics-Datei exportieren.",
  applicationCategory: "SportsApplication",
  operatingSystem: "Any",
  inLanguage: "de-CH",
  isAccessibleForFree: true,
  author: {
    "@type": "Person",
    name: "Wei Li Gao",
    url: "https://github.com/weiligao",
  },
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "CHF",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const messages = getMessages(DEFAULT_LOCALE);
  return (
    // suppressHydrationWarning: the theme script below may add data-theme to <html>
    // before React hydrates (this element only; children are still checked).
    <html lang="de-CH" className={`${atkinson.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* Restores a stored light/dark choice before the first paint. Safe: a constant
            from src/lib/theme.ts, no user input. */}
        {/* eslint-disable-next-line react/no-danger */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/* JSON-LD must be raw script content. Safe: fixed data from this file, and "<" is
            escaped so no value could ever close the script tag. */}
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded focus:bg-surface focus:text-glacier-700 focus:font-semibold focus:shadow-lg focus:outline-2 focus:outline-glacier-600"
        >
          {messages.common.skipToContent}
        </a>
        <LocaleProvider locale={DEFAULT_LOCALE}>
          {children}
          <Footer locale={DEFAULT_LOCALE} />
        </LocaleProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
