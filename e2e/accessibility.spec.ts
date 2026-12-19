import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, resultCount, test, WCAG_TAGS } from "./fixtures";

const PAGES = [
  { path: "/", ready: (page: Page) => expect(resultCount(page)).toBeVisible() },
  // Only favorites, signed out: the sign-in hint.
  {
    path: "/?favorites=1",
    ready: (page: Page) => expect(page.getByText("Melde dich an, um deine Favoriten zu sehen.")).toBeVisible(),
  },

  { path: "/mcp", ready: (page: Page) => expect(page.getByRole("heading", { level: 1 })).toBeVisible() },
  { path: "/privacy", ready: (page: Page) => expect(page.getByRole("heading", { level: 1 })).toBeVisible() },
  { path: "/legal", ready: (page: Page) => expect(page.getByRole("heading", { level: 1 })).toBeVisible() },
  { path: "/tours/ski-tours", ready: (page: Page) => expect(page.getByRole("heading", { level: 1 })).toBeVisible() },
  { path: "/en", ready: (page: Page) => expect(page.getByTitle(/\d+ of \d+ tours shown/)).toBeVisible() },
  {
    path: "/en/tours/ski-tours",
    ready: (page: Page) => expect(page.getByRole("heading", { level: 1 })).toBeVisible(),
  },
  { path: "/en/mcp", ready: (page: Page) => expect(page.getByRole("heading", { level: 1 })).toBeVisible() },
  {
    path: "/login",
    ready: (page: Page) => expect(page.getByRole("button", { name: "Mit Passkey anmelden" })).toBeVisible(),
  },
  {
    path: "/en/login",
    ready: (page: Page) => expect(page.getByRole("button", { name: "Sign in with a passkey" })).toBeVisible(),
  },
  { path: "/en/nirgends", ready: (page: Page) => expect(page.getByRole("heading", { level: 1 })).toBeVisible() },
];

test("the calendar's tour dialog has no WCAG 2.2 AA violations detected by axe", async ({
  page,
  tourApi: _tourApi,
}) => {
  await page.goto("/?view=calendar");
  await page
    .getByRole("button", { name: /^Tour öffnen: / })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).include("[role=dialog]").withTags(WCAG_TAGS).analyze();
  expect(violations.map((v) => `${v.id} (${v.impact}): ${v.help}`)).toEqual([]);
});

test("the loading placeholder has no WCAG 2.2 AA violations detected by axe", async ({ page }) => {
  // Never answer the tour requests, so the page stays in its loading state.
  await page.route("**/api/scrape?year=*", () => new Promise<void>(() => {}));
  await page.goto("/");
  await expect(page.getByTestId("tours-skeleton")).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(violations.map((v) => `${v.id} (${v.impact}): ${v.help}`)).toEqual([]);
});

for (const { path, ready } of PAGES) {
  test.describe(`page ${path}`, () => {
    test("has no WCAG 2.2 AA violations detected by axe", async ({ page, tourApi: _tourApi }) => {
      await page.goto(path);
      await ready(page);
      const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      const summary = violations.map((v) => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.length} element(s)`);
      expect(summary).toEqual([]);
    });

    test("has no horizontal page scroll", async ({ page, tourApi: _tourApi }) => {
      await page.goto(path);
      await ready(page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}
