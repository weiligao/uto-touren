import { DEFAULT_LOCALE, getMessages, localePath, type Locale } from "@/lib/i18n";
import type { Metadata } from "next";

/** Public base URL of the app, used for absolute URLs (metadataBase, sitemap, robots). */
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://uto-touren.vercel.app";

/** Open Graph fields every page shares. */
const SITE_OPEN_GRAPH = {
  type: "website",
  locale: "de_CH",
  siteName: "UtoTouren",
} satisfies Metadata["openGraph"];

/** The site-wide link preview image in one language (public/og-image*.png). */
function siteImages(locale: Locale) {
  return [{ url: getMessages(locale).meta.ogImage, width: 1200, height: 630, alt: "UtoTouren" }];
}

/**
 * The language versions of a page that exists in both languages, by hreflang, as site
 * paths: German at the given path, English under /en at the same path unless given its
 * own. x-default is German, the site's default. Used in page metadata (<link
 * rel="alternate" hreflang>) and the sitemap, so search engines pair the two versions
 * instead of treating them as unrelated pages.
 */
export function languageAlternates(
  germanPath: string,
  englishPath = localePath("en", germanPath),
): Record<string, string> {
  return {
    "de-CH": germanPath,
    en: englishPath,
    "x-default": germanPath,
  };
}

/** A site path as an absolute URL ("/" is the bare APP_URL, as in the sitemap). */
export function absoluteUrl(path: string): string {
  return path === "/" ? APP_URL : `${APP_URL}${path}`;
}

interface PageMetadataInput {
  /** Path of the page, e.g. "/mcp" or "/en/tours/ski-tours". Resolved against metadataBase. */
  path: string;
  /** The page's language, for its Open Graph locale. German if left out. */
  locale?: Locale;
  /** For pages in both languages: their versions by hreflang (see languageAlternates). */
  languages?: Record<string, string>;
  title: string;
  description: string;
  noindex?: boolean;
  /**
   * The page has its own opengraph-image and twitter-image files. Explicit images in
   * metadata would win over those files, so none are set here.
   */
  ownPreviewImage?: boolean;
}

/**
 * Metadata for a page below the root. Sets the page's own canonical and Open Graph
 * URL: Next would otherwise inherit the root layout's ("/"), marking the page as a
 * copy of the home page. Next replaces a page's `openGraph` whole rather than merging
 * it with the layout's, so the shared fields are repeated here.
 */
export function pageMetadata({
  path,
  title,
  description,
  noindex = false,
  ownPreviewImage = false,
  locale = DEFAULT_LOCALE,
  languages,
}: PageMetadataInput): Metadata {
  const ogLocale = getMessages(locale).meta.ogLocale;
  return {
    title,
    description,
    alternates: { canonical: path, ...(languages ? { languages } : {}) },
    openGraph: {
      ...SITE_OPEN_GRAPH,
      locale: ogLocale,
      ...(ownPreviewImage ? {} : { images: siteImages(locale) }),
      url: path,
      title,
      description,
    },
    // The page's own card, so X doesn't inherit the root layout's image.
    ...(ownPreviewImage ? { twitter: { card: "summary_large_image", title, description } } : {}),
    ...(noindex ? { robots: { index: false } } : {}),
  };
}

/** The root layout's metadata: the site-wide defaults for one language. */
export function siteMetadata(locale: Locale): Metadata {
  const m = getMessages(locale).meta;
  const home = localePath(locale, "/");
  return {
    metadataBase: new URL(APP_URL),
    alternates: { canonical: home, languages: languageAlternates("/") },
    title: { default: m.siteTitle, template: "%s — UtoTouren" },
    description: m.siteDescription,
    keywords: m.keywords,
    openGraph: {
      ...SITE_OPEN_GRAPH,
      images: siteImages(locale),
      locale: m.ogLocale,
      url: home,
      title: m.siteTitle,
      description: m.shareDescription,
    },
    twitter: {
      card: "summary_large_image",
      title: m.siteTitle,
      description: m.shareDescription,
      images: [m.ogImage],
    },
    robots: { index: true, follow: true },
    verification: { google: "0xh-tgjalWjkz4wb8gMfLw-ANaYUs5C--K7yptojHNw" },
  };
}

/** Structured data (schema.org WebApplication) for the root layout, in one language. */
export function siteJsonLd(locale: Locale) {
  const m = getMessages(locale);
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "UtoTouren",
    url: `${APP_URL}${localePath(locale, "/") === "/" ? "" : localePath(locale, "/")}`,
    description: m.meta.appDescription,
    applicationCategory: "SportsApplication",
    operatingSystem: "Any",
    inLanguage: m.intlLocale,
    isAccessibleForFree: true,
    author: { "@type": "Person", name: "Wei Li Gao", url: "https://github.com/weiligao" },
    offers: { "@type": "Offer", price: "0", priceCurrency: "CHF" },
  };
}
