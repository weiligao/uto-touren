import { metadata as legalMetadata } from "@/app/(de)/legal/page";
import { metadata as mcpMetadata } from "@/app/(de)/mcp/page";
import { metadata as englishMcpMetadata } from "@/app/(en)/en/mcp/page";
import { metadata as privacyMetadata } from "@/app/(de)/privacy/page";
import { tourTypeMetadata } from "@/app/views/TourTypeView";
import { languageAlternates, pageMetadata, siteMetadata } from "@/app/seo";
import type { Metadata } from "next";
import { describe, expect, it } from "vitest";

// Next inherits `alternates` and `openGraph` from the root layout when a page leaves
// them out, so a page without its own would claim to be a copy of the home page.
describe.each([
  ["/mcp", mcpMetadata],
  ["/privacy", privacyMetadata],
  ["/legal", legalMetadata],
] as [string, Metadata][])("metadata of %s", (path, metadata) => {
  it("has its own canonical URL", () => {
    expect(metadata.alternates?.canonical).toBe(path);
  });

  it("has its own Open Graph URL and keeps the shared image", () => {
    expect(metadata.openGraph?.url).toBe(path);
    expect(metadata.openGraph?.images).toEqual([expect.objectContaining({ url: "/og-image.png" })]);
  });
});

describe("pageMetadata", () => {
  it("uses the page title and description for Open Graph", () => {
    const metadata = pageMetadata({ path: "/x", title: "Titel", description: "Beschreibung" });
    expect(metadata.openGraph).toMatchObject({ title: "Titel", description: "Beschreibung", siteName: "UtoTouren" });
  });

  it("sets noindex only when asked", () => {
    expect(pageMetadata({ path: "/x", title: "T", description: "D" }).robots).toBeUndefined();
    expect(pageMetadata({ path: "/x", title: "T", description: "D", noindex: true }).robots).toEqual({ index: false });
  });

  it("leaves the preview image to the page's own image files when it has them", () => {
    const shared = pageMetadata({ path: "/x", title: "T", description: "D" });
    expect(shared.openGraph?.images).toBeDefined();
    expect(shared.twitter).toBeUndefined(); // inherits the root layout's card

    const own = pageMetadata({ path: "/x", title: "T", description: "D", ownPreviewImage: true });
    expect(own.openGraph?.images).toBeUndefined();
    expect(own.twitter).toEqual({ card: "summary_large_image", title: "T", description: "D" });
  });
});

describe("language alternates (hreflang)", () => {
  it("pairs the German and English path, with German as the default", () => {
    expect(languageAlternates("/touren/skitouren", "/en/tours/ski-tours")).toEqual({
      "de-CH": "/touren/skitouren",
      en: "/en/tours/ski-tours",
      "x-default": "/touren/skitouren",
    });
  });

  it("are set for the home page and tour type pages in both languages", () => {
    for (const locale of ["de", "en"] as const) {
      expect(siteMetadata(locale).alternates?.languages).toEqual(languageAlternates("/"));
      expect(tourTypeMetadata(locale, locale === "de" ? "skitouren" : "ski-tours").alternates?.languages).toEqual(
        languageAlternates("/touren/skitouren", "/en/tours/ski-tours"),
      );
    }
    expect(siteMetadata("en").alternates?.canonical).toBe("/en");
    expect(tourTypeMetadata("en", "ski-tours").alternates?.canonical).toBe("/en/tours/ski-tours");
  });

  it("are set on the MCP page, in both languages", () => {
    expect(mcpMetadata.alternates?.languages).toEqual(languageAlternates("/mcp"));
    expect(englishMcpMetadata.alternates?.languages).toEqual(languageAlternates("/mcp"));
    expect(englishMcpMetadata.alternates?.canonical).toBe("/en/mcp");
  });

  it("are left out on German-only pages", () => {
    for (const metadata of [legalMetadata, privacyMetadata]) {
      expect(metadata.alternates?.languages).toBeUndefined();
    }
  });
});

describe("site-wide preview image", () => {
  it("is the image of the page's language", () => {
    const image = (locale: "de" | "en") => {
      const images = siteMetadata(locale).openGraph?.images;
      return Array.isArray(images) ? images[0] : images;
    };
    expect(image("de")).toMatchObject({ url: "/og-image.png" });
    expect(image("en")).toMatchObject({ url: "/og-image-en.png" });
    expect(siteMetadata("en").twitter?.images).toEqual(["/og-image-en.png"]);
  });

  it("is left to the tour type pages' own images in both languages", () => {
    expect(tourTypeMetadata("de", "skitouren").openGraph?.images).toBeUndefined();
    expect(tourTypeMetadata("en", "ski-tours").openGraph?.images).toBeUndefined();
  });
});
