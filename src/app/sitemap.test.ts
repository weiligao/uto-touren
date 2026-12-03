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
        `${APP_URL}/touren/skitouren`,
        `${APP_URL}/en/touren/skitouren`,
        `${APP_URL}/touren/jugend`,
        `${APP_URL}/en/touren/jugend`,
      ]),
    );
    expect(urls).not.toContain(`${APP_URL}/privacy`);
    expect(urls).not.toContain(`${APP_URL}/en/mcp`);
  });

  it("pairs both language versions of a page, German as the default", () => {
    const languages = {
      "de-CH": `${APP_URL}/touren/skitouren`,
      en: `${APP_URL}/en/touren/skitouren`,
      "x-default": `${APP_URL}/touren/skitouren`,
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

  it("gives German-only pages no language alternates", () => {
    expect(sitemap().find((entry) => entry.url === `${APP_URL}/mcp`)?.alternates).toBeUndefined();
  });
});
