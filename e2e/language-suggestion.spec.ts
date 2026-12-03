import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, resultCount, test, WCAG_TAGS } from "./fixtures";

const bar = (page: Page) => page.getByRole("region", { name: "Language" });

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

test("German browsers see no suggestion", async ({ page, tourApi: _tourApi }) => {
  // The project default locale is de-CH.
  await page.goto("/");
  await expect(resultCount(page)).toBeVisible();
  await expect(bar(page)).toBeHidden();
});
