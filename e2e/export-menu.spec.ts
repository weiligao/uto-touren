import type { Locator, Page } from "@playwright/test";
import { expect, resultCount, test } from "./fixtures";

/**
 * Every entry of the open export menu must be on screen and on top at its centre.
 * toBeVisible() isn't enough: an entry clipped by a scrolling ancestor still has a box,
 * but a click there hits whatever is drawn instead.
 */
async function expectMenuFullyReachable(page: Page) {
  const items = page.getByRole("menuitem");
  await expect(items.first()).toBeVisible();
  const count = await items.count();
  expect(count).toBeGreaterThan(1);
  for (let i = 0; i < count; i++) {
    const item = items.nth(i);
    const onTop = await item.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const inViewport = r.top >= 0 && r.left >= 0 && r.bottom <= window.innerHeight && r.right <= window.innerWidth;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return inViewport && hit !== null && el.contains(hit);
    });
    expect(onTop, `menu entry ${i + 1} of ${count} is clipped or covered`).toBe(true);
  }
}

/** The last tour row's export button; on phones the row is expanded first. */
async function lastRowExportButton(page: Page, isMobile: boolean): Promise<Locator> {
  const table = page.getByRole("table", { name: "Tourenliste" });
  if (isMobile) {
    await table
      .getByRole("button", { name: / aufklappen$/ })
      .last()
      .click();
  }
  return table
    .getByRole("button", { name: /^(Kal\.|Kalender): Export für / })
    .filter({ visible: true })
    .last();
}

test.describe("calendar export menu", () => {
  test("opens fully on the last row of the table, not cut off by the table", async ({
    page,
    isMobile,
    tourApi: _tourApi,
  }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();

    const button = await lastRowExportButton(page, isMobile);
    await button.scrollIntoViewIfNeeded();
    await button.click();

    await expectMenuFullyReachable(page);
  });

  test("opens fully inside the calendar's tour dialog", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/?view=calendar");
    await page
      .getByRole("button", { name: /^Tour öffnen: / })
      .first()
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: /^Kalender: Export für / }).click();

    await expectMenuFullyReachable(page);
    // The menu still belongs to its button: Escape closes it and returns focus there.
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toBeHidden();
    await expect(dialog.getByRole("button", { name: /^Kalender: Export für / })).toBeFocused();
  });
});
