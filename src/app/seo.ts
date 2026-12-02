import type { Metadata } from "next";

/** Public base URL of the app, used for absolute URLs (metadataBase, sitemap, robots). */
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://uto-touren.vercel.app";

/** Open Graph fields every page shares. */
export const SITE_OPEN_GRAPH = {
  type: "website",
  locale: "de_CH",
  siteName: "UtoTouren",
  images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "UtoTouren" }],
} satisfies Metadata["openGraph"];

interface PageMetadataInput {
  /** Path of the page, e.g. "/mcp". Resolved against metadataBase. */
  path: string;
  title: string;
  description: string;
  noindex?: boolean;
}

/**
 * Metadata for a page below the root. Sets the page's own canonical and Open Graph
 * URL: Next would otherwise inherit the root layout's ("/"), marking the page as a
 * copy of the home page. Next replaces a page's `openGraph` whole rather than merging
 * it with the layout's, so the shared fields are repeated here.
 */
export function pageMetadata({ path, title, description, noindex = false }: PageMetadataInput): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { ...SITE_OPEN_GRAPH, url: path, title, description },
    ...(noindex ? { robots: { index: false } } : {}),
  };
}
