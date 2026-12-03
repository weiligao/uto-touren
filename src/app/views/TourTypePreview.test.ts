import * as germanOpenGraph from "@/app/(de)/touren/[slug]/opengraph-image";
import * as germanTwitter from "@/app/(de)/touren/[slug]/twitter-image";
import * as englishOpenGraph from "@/app/(en)/en/touren/[slug]/opengraph-image";
import * as englishTwitter from "@/app/(en)/en/touren/[slug]/twitter-image";
import { getMessages } from "@/lib/i18n";
import { describe, expect, it } from "vitest";

// Next reads an image route's alt, size and contentType statically, so the route files
// spell them out as literals. The alt text belongs in the dictionaries (meta.previewAlt);
// this keeps the literals equal to it, so the two can't drift apart.
describe("tour type preview image routes", () => {
  it.each([
    ["de", "opengraph-image", germanOpenGraph],
    ["de", "twitter-image", germanTwitter],
    ["en", "opengraph-image", englishOpenGraph],
    ["en", "twitter-image", englishTwitter],
  ] as const)("%s %s uses the dictionary's alt text and the preview size", (locale, _file, route) => {
    expect(route.alt).toBe(getMessages(locale).meta.previewAlt);
    expect(route.size).toEqual({ width: 1200, height: 630 });
    expect(route.contentType).toBe("image/png");
  });
});
