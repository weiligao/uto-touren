import { expect, test } from "./fixtures";

/** Width and height from a PNG's IHDR chunk. */
function pngSize(body: Buffer): { width: number; height: number } {
  expect(body.subarray(1, 4).toString("latin1")).toBe("PNG");
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) };
}

test.describe("link preview images", () => {
  for (const path of ["/touren/skitouren", "/en/touren/skitouren"]) {
    test(`${path} has its own preview image for Open Graph and X`, async ({ page, request }) => {
      await page.goto(path);

      for (const [selector, file] of [
        ['meta[property="og:image"]', "opengraph-image"],
        ['meta[name="twitter:image"]', "twitter-image"],
      ] as const) {
        const url = await page.locator(selector).getAttribute("content");
        // The image of this page in this language (path prefix, then the route's file).
        expect(new URL(url ?? "").pathname).toMatch(new RegExp(`^${path}/${file}`));

        // Fetched from this server: the meta tag holds the production URL.
        const res = await request.get(new URL(url ?? "").pathname + new URL(url ?? "").search);
        expect(res.status()).toBe(200);
        expect(res.headers()["content-type"]).toBe("image/png");
        expect(pngSize(await res.body())).toEqual({ width: 1200, height: 630 });
      }
    });
  }

  test("the English site uses the English site-wide preview image", async ({ page, request }) => {
    await page.goto("/en");
    const url = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(url).toMatch(/\/og-image-en\.png$/);
    const res = await request.get(new URL(url ?? "").pathname);
    expect(res.status()).toBe(200);
    expect(pngSize(await res.body())).toEqual({ width: 1200, height: 630 });
  });

  test("other pages keep the site-wide preview image", async ({ page }) => {
    await page.goto("/mcp");
    expect(await page.locator('meta[property="og:image"]').getAttribute("content")).toMatch(/\/og-image\.png$/);
  });
});
