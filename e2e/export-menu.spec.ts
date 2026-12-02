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

  test("stays inside a very short viewport and keeps every entry reachable", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    // Shorter than the open menu (about 80px with the fixture's two entries), so it is
    // capped and scrolls: e.g. a phone in landscape with zoomed text.
    const viewportHeight = 70;
    await page.setViewportSize({ width: 640, height: viewportHeight });

    const button = page
      .getByRole("table", { name: "Tourenliste" })
      .getByRole("button", { name: /^(Kal\.|Kalender): Export für / })
      .filter({ visible: true })
      .first();
    await button.scrollIntoViewIfNeeded();
    await button.click();

    const menu = page.getByRole("menu");
    await expect(page.getByRole("menuitem").first()).toBeVisible();
    const box = await menu.boundingBox();
    expect(box?.y).toBeGreaterThanOrEqual(0);
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(viewportHeight);

    // Scrolling inside the capped menu sticks: it must not jump back to the top on the
    // next frame (the menu repositions itself on scroll events).
    const scrolledTo = await menu.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
      return el.scrollTop;
    });
    expect(scrolledTo).toBeGreaterThan(0);
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 50)))),
    );
    expect(await menu.evaluate((el) => el.scrollTop)).toBe(scrolledTo);
    // A scroll elsewhere repositions the menu; that must keep its scroll position too.
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          document.dispatchEvent(new Event("scroll"));
          requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 50)));
        }),
    );
    expect(await menu.evaluate((el) => el.scrollTop)).toBe(scrolledTo);

    // Each entry can be scrolled to within the menu and is then on top.
    const items = page.getByRole("menuitem");
    for (let i = 0; i < (await items.count()); i++) {
      await items.nth(i).scrollIntoViewIfNeeded();
      const onTop = await items.nth(i).evaluate((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return hit !== null && el.contains(hit);
      });
      expect(onTop, `menu entry ${i + 1} can't be reached`).toBe(true);
    }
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

  test("keeps its size while the tour details load, so nothing jumps", async ({
    page,
    isMobile,
    tourApi: _tourApi,
  }) => {
    // Hold the details back so the placeholder shows, then answer with a registration
    // date: the usual case, with both Google Kalender entries and the .ics download.
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/tour-detail?*", async (route) => {
      await gate;
      await route.fulfill({
        json: {
          route_details: null,
          additional_info: null,
          equipment: null,
          travel_route: null,
          accommodation: null,
          costs: null,
          registration_start: "2026-01-15",
        },
      });
    });

    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    await (await lastRowExportButton(page, isMobile)).click();

    const menu = page.getByRole("menu");
    await expect(menu).toHaveAttribute("aria-busy", "true");
    const loadingHeight = (await menu.boundingBox())?.height;

    release();
    await expect(page.getByRole("menuitem")).toHaveCount(3);
    const loadedHeight = (await menu.boundingBox())?.height;
    expect(loadingHeight).toBe(loadedHeight);
  });
});
