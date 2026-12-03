import { metadata as legalMetadata } from "@/app/(de)/legal/page";
import { metadata as mcpMetadata } from "@/app/(de)/mcp/page";
import { metadata as privacyMetadata } from "@/app/(de)/privacy/page";
import { pageMetadata } from "@/app/seo";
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
