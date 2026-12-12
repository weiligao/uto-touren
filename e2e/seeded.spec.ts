import AxeBuilder from "@axe-core/playwright";
import { expect, test, WCAG_TAGS } from "./fixtures";

// Runs against the app server with a seeded, read-only fake Redis (e2e/start-servers.mjs),
// so pages that render tours on the server show real rows here. Titles below are the
// seeded ones.

const SKI_TITLES = Array.from({ length: 25 }, (_, i) => `Seeded Skitour ${String(i + 1).padStart(2, "0")}`);

test.beforeAll(async ({ request }) => {
  // The launcher starts this server alongside the main one; wait until it answers.
  await expect.poll(async () => (await request.get("/mcp").catch(() => null))?.status(), { timeout: 30_000 }).toBe(200);
});

test.describe("tour type page with tours", () => {
  test("lists every upcoming tour of its type in the server HTML, in date order", async ({ request }) => {
    const html = await (await request.get("/tours/ski-tours")).text();

    const positions = SKI_TITLES.map((title) => html.indexOf(title));
    expect(positions.every((pos) => pos >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(html).not.toMatch(/Seeded (Wanderung|Jugend|vergangene)/);
    expect(html).toContain("25 ausgeschriebene Touren");
    expect(html).not.toContain("Mehr anzeigen");
  });

  test("lists the tours of all its types on a page with several", async ({ page }) => {
    await page.goto("/tours/youth-tours");
    const table = page.getByRole("table", { name: "Tourenliste" });
    await expect(table.getByRole("link", { name: /^Seeded Jugend-Skitour/ })).toBeVisible();
    await expect(table.getByRole("link", { name: /^Seeded Jugend-Klettern/ })).toBeVisible();
    await expect(table.getByRole("link", { name: /Seeded Skitour/ })).toHaveCount(0);
  });

  test("has no WCAG 2.2 AA violations and no horizontal page scroll, with every status shown", async ({ page }) => {
    await page.goto("/tours/ski-tours");
    await expect(page.getByRole("link", { name: /^Seeded Skitour 25/ })).toBeVisible();

    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test.describe("English tour type page with tours", () => {
  test("lists the same tours with English labels, no WCAG 2.2 AA violations and no horizontal scroll", async ({
    page,
  }) => {
    await page.goto("/en/tours/ski-tours");
    await expect(page.getByRole("heading", { level: 2 })).toHaveText("25 upcoming tours");
    await expect(page.getByRole("link", { name: /^Seeded Skitour 25/ })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en-US");

    const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(results.violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test.describe("home page server render", () => {
  test("puts the upcoming cached tours in the initial HTML, without past ones", async ({ request }) => {
    const html = await (await request.get("/")).text();

    expect(html).toContain("Seeded Skitour 01");
    expect(html).toContain("Seeded Wanderung 1");
    expect(html).not.toContain("Seeded vergangene Skitour");
  });
});
