import sitemap from "@/app/sitemap";
import { APP_URL } from "@/app/seo";
import { describe, expect, it } from "vitest";

describe("sitemap", () => {
  it("lists the home page, /mcp and every tour type page", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toEqual(
      expect.arrayContaining([APP_URL, `${APP_URL}/mcp`, `${APP_URL}/touren/skitouren`, `${APP_URL}/touren/jugend`]),
    );
    expect(urls).not.toContain(`${APP_URL}/privacy`);
  });
});
