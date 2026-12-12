import sitemap from "@/app/sitemap";
import { APP_URL } from "@/app/seo";
import { describe, expect, it } from "vitest";

describe("sitemap", () => {
  it("lists the home page, /mcp and every tour type page, in German and English", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toEqual(
      expect.arrayContaining([
        APP_URL,
        `${APP_URL}/en`,
        `${APP_URL}/mcp`,
        `${APP_URL}/en/mcp`,
        `${APP_URL}/tours/ski-tours`,
        `${APP_URL}/en/tours/ski-tours`,
        `${APP_URL}/tours/youth-tours`,
        `${APP_URL}/en/tours/youth-tours`,
      ]),
    );
    expect(urls).not.toContain(`${APP_URL}/privacy`);
  });

  it("pairs both language versions of a page, German as the default", () => {
    const languages = {
      "de-CH": `${APP_URL}/tours/ski-tours`,
      en: `${APP_URL}/en/tours/ski-tours`,
      "x-default": `${APP_URL}/tours/ski-tours`,
    };
    for (const url of [languages["de-CH"], languages.en]) {
      expect(sitemap().find((entry) => entry.url === url)?.alternates).toEqual({ languages });
    }
    expect(sitemap().find((entry) => entry.url === `${APP_URL}/en`)?.alternates?.languages).toEqual({
      "de-CH": APP_URL,
      en: `${APP_URL}/en`,
      "x-default": APP_URL,
    });
  });

  it("pairs the MCP page too", () => {
    expect(sitemap().find((entry) => entry.url === `${APP_URL}/en/mcp`)?.alternates?.languages).toEqual({
      "de-CH": `${APP_URL}/mcp`,
      en: `${APP_URL}/en/mcp`,
      "x-default": `${APP_URL}/mcp`,
    });
  });
});
