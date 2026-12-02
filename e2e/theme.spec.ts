import { expect, resultCount, test } from "./fixtures";
import type { Page } from "@playwright/test";

/** The page background: rock-50 in the active scheme. */
const LIGHT_BG = "rgb(245, 247, 246)";
const DARK_BG = "rgb(16, 22, 20)";

const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test.describe("dark mode", () => {
  test("follows the system setting by default", async ({ page, tourApi: _tourApi }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    expect(await background(page)).toBe(DARK_BG);

    await page.emulateMedia({ colorScheme: "light" });
    expect(await background(page)).toBe(LIGHT_BG);
  });

  test("a chosen theme overrides the system, survives a reload without a flash, and can be undone", async ({
    page,
    tourApi: _tourApi,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();

    const group = page.getByRole("group", { name: "Darstellung" });
    await group.getByText("Dunkel").click();
    await expect(group.getByRole("radio", { name: "Dunkel" })).toBeChecked();
    expect(await background(page)).toBe(DARK_BG);

    // Applied by the head script, before the page's JavaScript runs: already set
    // as soon as the HTML is parsed, so the light theme never flashes.
    await page.reload({ waitUntil: "domcontentloaded" });
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe("dark");
    expect(await background(page)).toBe(DARK_BG);
    await expect(page.getByRole("group", { name: "Darstellung" }).getByRole("radio", { name: "Dunkel" })).toBeChecked();

    await page.getByRole("group", { name: "Darstellung" }).getByText("Automatisch").click();
    expect(await background(page)).toBe(LIGHT_BG);
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBeNull();
  });
});
