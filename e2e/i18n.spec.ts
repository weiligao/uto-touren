import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/** The result counter, in English: "12 of 24 tours shown" (title on all widths). */
const englishCount = (page: Page) => page.getByTitle(/\d+ of \d+ tours shown/);

test.describe("English site", () => {
  test("shows the tour finder in English, with SAC's titles as they are", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/en");
    await expect(englishCount(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.lang)).toBe("en-US");
    await expect(page.getByRole("tab", { name: "Table" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Type" })).toBeVisible();
    // Tour titles come from SAC and stay German.
    await expect(page.getByRole("link", { name: /^Testtour / }).first()).toBeVisible();
  });

  test("the language switch keeps the current filters, both ways", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/?types=Sk");
    await expect(page.getByTitle(/\d+ von \d+ Touren angezeigt/)).toBeVisible();

    await page.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en\?types=Sk$/);
    await expect(englishCount(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Ski tour", pressed: true })).toBeVisible();

    await page.getByRole("link", { name: "Deutsch" }).click();
    await expect(page).toHaveURL(/\/\?types=Sk$/);
    await expect(page.getByRole("button", { name: "Skitour", pressed: true })).toBeVisible();
  });

  test("a tour type page switches to its counterpart", async ({ page }) => {
    await page.goto("/touren/skitouren");
    await page.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en\/tours\/ski-tours$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ski tours of SAC Section Uto");

    await page.getByRole("banner").getByRole("link", { name: "Deutsch" }).click();
    await expect(page).toHaveURL(/\/touren\/skitouren$/);
  });

  test("the MCP page switches to its English counterpart and back", async ({ page }) => {
    await page.goto("/mcp");
    await page.getByRole("link", { name: "English" }).click();
    await expect(page).toHaveURL(/\/en\/mcp$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("MCP interface for AI assistants");
    await expect(page.getByRole("region", { name: "Server URL" })).toContainText("/api/mcp");

    await page.getByRole("link", { name: "Deutsch" }).click();
    await expect(page).toHaveURL(/\/mcp$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("MCP-Schnittstelle für KI-Assistenten");
  });

  test("the switch names the other language in that language", async ({ page }) => {
    await page.goto("/en/tours/ski-tours");
    // The switch in the header band (the "Auf Deutsch anzeigen" bar may show too).
    const toGerman = page.getByRole("banner").getByRole("link", { name: "Deutsch" });
    await expect(toGerman).toHaveAttribute("lang", "de");
    await expect(toGerman).toHaveAttribute("hreflang", "de");
    await expect(toGerman).toHaveText("Deutsch");
  });

  test("/de sends visitors to the German page", async ({ page }) => {
    await page.goto("/de/touren/skitouren");
    await expect(page).toHaveURL(/\/touren\/skitouren$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Skitouren der SAC-Sektion Uto");
  });

  test("tour type pages only answer to their own language's slug", async ({ page }) => {
    expect((await page.goto("/en/touren/skitouren"))?.status()).toBe(404);
    expect((await page.goto("/en/tours/skitouren"))?.status()).toBe(404);
    expect((await page.goto("/touren/ski-tours"))?.status()).toBe(404);
  });

  test("unknown pages get a 404 page in the right language", async ({ page }) => {
    const english = await page.goto("/en/nirgends");
    expect(english?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
    expect(await page.evaluate(() => document.documentElement.lang)).toBe("en-US");

    const german = await page.goto("/nirgends");
    expect(german?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Seite nicht gefunden");
  });

  test("the English footer links to English tour pages and marks German-only pages", async ({ page }) => {
    await page.goto("/en/tours/ski-tours");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Ski tours" })).toHaveAttribute("href", "/en/tours/ski-tours");
    await expect(footer.getByRole("link", { name: "MCP interface" })).toHaveAttribute("href", "/en/mcp");
    const privacy = footer.getByRole("link", { name: "Privacy policy (in German)" });
    await expect(privacy).toHaveAttribute("href", "/privacy");
    await expect(privacy).toHaveAttribute("hreflang", "de");
  });

  test("both language versions point to each other for search engines", async ({ page, request }) => {
    const alternates = async () =>
      page.evaluate(() =>
        Object.fromEntries(
          [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => [
            l.getAttribute("hreflang"),
            new URL(l.getAttribute("href") ?? "").pathname,
          ]),
        ),
      );
    const expected = { "de-CH": "/touren/skitouren", en: "/en/tours/ski-tours", "x-default": "/touren/skitouren" };

    await page.goto("/touren/skitouren");
    expect(await alternates()).toEqual(expected);
    await page.goto("/en/tours/ski-tours");
    expect(await alternates()).toEqual(expected);
    await page.goto("/privacy");
    expect(await alternates()).toEqual({});

    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/en/tours/ski-tours</loc>");
    expect(sitemap).toMatch(/hreflang="en"[^>]*href="[^"]*\/en\/tours\/ski-tours"/);
  });
});
