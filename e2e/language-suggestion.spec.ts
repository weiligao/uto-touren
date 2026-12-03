import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, resultCount, test, WCAG_TAGS } from "./fixtures";

const bar = (page: Page) => page.getByRole("region", { name: "Language" });
const germanBar = (page: Page) => page.getByRole("region", { name: "Sprache" });

test.describe("English suggestion for an English browser", () => {
  test.use({ locale: "en-US" });

  test("offers the English page, with no WCAG 2.2 AA violations", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    await expect(bar(page)).toContainText("This page is also available in English.");
    await expect(bar(page)).toHaveAttribute("lang", "en");

    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test("leads to the English page, keeping the filters", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/?types=Sk");
    await bar(page).getByRole("link", { name: "Show in English" }).click();
    await expect(page).toHaveURL(/\/en\?types=Sk$/);
    await expect(page.getByRole("button", { name: "Ski tour", pressed: true })).toBeVisible();
  });

  test("stays dismissed after a reload", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/touren/skitouren");
    await bar(page).getByRole("button", { name: "Don't show again" }).click();
    await expect(bar(page)).toBeHidden();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(bar(page)).toBeHidden();
  });

  test("keyboard users keep their place after dismissing it", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    await bar(page).getByRole("button", { name: "Don't show again" }).focus();
    await page.keyboard.press("Enter");

    await expect(bar(page)).toBeHidden();
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("main-content");
    // The next Tab lands on the first control of the main content, not the header.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("tab", { name: "Tabelle" })).toBeFocused();
  });

  test("reserves scroll space that follows the bar's height", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/");
    await expect(bar(page)).toBeVisible();
    const reserved = () => page.evaluate(() => parseFloat(document.documentElement.style.scrollPaddingBottom));
    const barHeight = async () => (await bar(page).boundingBox())?.height ?? 0;

    expect(await reserved()).toBeCloseTo((await barHeight()) + 24, 0);
    // Narrow enough that the bar wraps onto more lines.
    await page.setViewportSize({ width: 320, height: 700 });
    await expect.poll(async () => Math.round((await reserved()) - (await barHeight()))).toBe(24);
  });

  test("isn't offered again after using the language switch", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/en");
    await page.getByRole("link", { name: "Deutsch" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(resultCount(page)).toBeVisible();
    await expect(bar(page)).toBeHidden();
  });

  test("isn't offered on German-only pages", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(bar(page)).toBeHidden();
  });
});

test.describe("English suggestion in dark mode", () => {
  test.use({ locale: "en-US", colorScheme: "dark" });

  test("has no WCAG 2.2 AA violations", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/");
    await expect(bar(page)).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });
});

test.describe("German suggestion for a German browser", () => {
  // The project default locale is de-CH.

  test("isn't shown on German pages", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    await expect(bar(page)).toBeHidden();
    await expect(germanBar(page)).toBeHidden();
  });

  test("offers the German page on English pages, in German, keeping the filters", async ({
    page,
    tourApi: _tourApi,
  }) => {
    await page.goto("/en?types=Sk");
    await expect(page.getByTitle(/\d+ of \d+ tours shown/)).toBeVisible();
    await expect(germanBar(page)).toContainText("Diese Seite gibt es auch auf Deutsch.");
    await expect(germanBar(page)).toHaveAttribute("lang", "de");

    const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);

    await germanBar(page).getByRole("link", { name: "Auf Deutsch anzeigen" }).click();
    await expect(page).toHaveURL(/\/\?types=Sk$/);
    await expect(page.getByRole("button", { name: "Skitour", pressed: true })).toBeVisible();
  });

  test("stays dismissed on English pages after a reload", async ({ page }) => {
    await page.goto("/en/touren/skitouren");
    await germanBar(page).getByRole("button", { name: "Nicht mehr anzeigen" }).click();
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(germanBar(page)).toBeHidden();
  });
});
