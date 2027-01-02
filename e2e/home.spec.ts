import type { Tour } from "../src/lib/types";
import { COMMA_TITLE, expect, resultCount, test } from "./fixtures";

const currentYear = new Date().getFullYear();
const nextYear = currentYear + 1;
/** All years the app knows about (2013 to next year), as strings. */
const allYears = Array.from({ length: nextYear - 2013 + 1 }, (_, i) => String(2013 + i));

test.describe("home page data loading", () => {
  test("default view loads only the current and next year", async ({ page, tourApi }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    expect([...new Set(tourApi.requestedYears)].sort()).toEqual([String(currentYear), String(nextYear)]);
  });

  test("showing past tours loads the remaining years", async ({ page, tourApi }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();

    await page.getByRole("button", { name: "Erweiterte Filter" }).click();
    await page.getByRole("switch", { name: "Vergangene Touren anzeigen" }).click();

    await expect.poll(() => new Set(tourApi.requestedYears).size).toBe(allYears.length);
    expect([...new Set(tourApi.requestedYears)].sort()).toEqual(allYears);
    // Every year has 12 fixture tours, all shown now.
    await expect(resultCount(page)).toHaveAttribute(
      "title",
      `${allYears.length * 12} von ${allYears.length * 12} Touren angezeigt`,
    );
  });

  test("a failed year shows a notice while other tours stay visible, and retry recovers", async ({ page, tourApi }) => {
    tourApi.failYears([nextYear]);
    await page.goto("/");

    const notice = page.getByText(`Touren für ${nextYear} konnten nicht geladen werden`);
    await expect(notice).toBeVisible();
    await expect(resultCount(page)).toBeVisible();

    tourApi.failYears([]);
    await page.getByRole("button", { name: "Noch einmal versuchen" }).click();
    await expect(notice).toBeHidden();
  });

  test("an error replaces the table only when nothing could be loaded", async ({ page, tourApi }) => {
    tourApi.failYears([currentYear, nextYear]);
    await page.goto("/");
    await expect(page.getByRole("alert").filter({ hasText: "Die Touren konnten nicht geladen werden." })).toBeVisible();
    await expect(resultCount(page)).toBeHidden();
  });
});

test.describe("shared filter links", () => {
  test("a selected title containing a comma survives a shared link", async ({ page, tourApi }) => {
    // Build the link the way the app writes it: the value is percent-encoded once by
    // the app (encodeList) and once more by URLSearchParams.
    const params = new URLSearchParams({ titles: encodeURIComponent(COMMA_TITLE) });
    await page.goto(`/?${params.toString()}`);

    await expect(resultCount(page)).toHaveAttribute("title", /^1 von /);
    await expect(page.getByText(COMMA_TITLE).first()).toBeVisible();
    expect(tourApi.requestedYears).toContain(String(nextYear));
  });

  test("filter changes are written back to the URL", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    await page.getByRole("button", { name: "Hochtour" }).first().click();
    await expect(page).toHaveURL(/[?&]types=Ht(&|$)/);
  });
});

test.describe("view tabs", () => {
  test("arrow keys wrap around and Home/End jump to the first and last tab", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    const table = page.getByRole("tab", { name: "Tabelle" });
    const calendar = page.getByRole("tab", { name: "Kalender" });

    await table.focus();
    await page.keyboard.press("ArrowRight");
    await expect(calendar).toBeFocused();
    await expect(calendar).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("ArrowRight"); // wraps around
    await expect(table).toBeFocused();
    await expect(table).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("ArrowLeft"); // wraps the other way
    await expect(calendar).toBeFocused();

    await page.keyboard.press("Home");
    await expect(table).toBeFocused();
    await page.keyboard.press("End");
    await expect(calendar).toBeFocused();
  });
});

test.describe("calendar view", () => {
  test("opens a tour's details as a dialog and closes it with Escape", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/?view=calendar");
    const entry = page.getByRole("button", { name: /^Tour öffnen: / }).first();
    await expect(entry).toBeVisible();
    // The matched element may get its name from a child, so read the label where it is.
    const label = await entry.evaluate(
      (el) =>
        el.getAttribute("aria-label") ??
        el.querySelector("[aria-label^='Tour öffnen: ']")?.getAttribute("aria-label") ??
        "",
    );
    // The name is "Tour öffnen: <title> (<status>)"; the status is checked below.
    const [, title = "", status = ""] = /^Tour öffnen: (.+) \(([^()]+)\)$/.exec(label) ?? [];
    expect(status).toBe("Offen");
    expect(title).not.toBe("");

    await entry.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(title);
    await expect(dialog.getByRole("button", { name: /^Kalender: Export für / })).toBeVisible();
    // Focus moves into the dialog (WAI-ARIA dialog pattern), on phones too.
    await expect(dialog.getByRole("button", { name: /^Schlie(ss|ß)en$/ })).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    // Focus returns to the entry that opened the dialog. Checked by name: FullCalendar
    // can render several elements per entry, so a re-resolved locator may not be the
    // node that was clicked.
    await expect(page.locator(":focus")).toHaveAttribute("aria-label", label);
  });
});

test.describe("searchable filters", () => {
  test("the title search is usable with the keyboard alone", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    await page.getByRole("button", { name: "Erweiterte Filter" }).click();

    const titleSearch = page.getByRole("combobox", { name: "Titel" });
    await titleSearch.fill("Testtour");
    const listbox = page.getByRole("listbox");
    await expect(listbox).toBeVisible();
    const options = listbox.getByRole("option");
    expect(await options.count()).toBeGreaterThan(2);
    const third = (await options.nth(2).textContent()) ?? "";
    expect(third).not.toBe("");

    // Focus stays in the input; the arrow keys move the highlight.
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(titleSearch).toBeFocused();
    await expect(titleSearch).toHaveAttribute(
      "aria-activedescendant",
      (await options.nth(2).getAttribute("id")) ?? "missing",
    );

    await page.keyboard.press("Enter");
    await expect(page.getByRole("button", { name: `${third} entfernen` })).toBeVisible();
    await expect(resultCount(page)).toHaveAttribute("title", /^1 von /);
    await expect(titleSearch).toBeFocused();

    // Leaving the field closes the list.
    await titleSearch.fill("Testtour");
    await expect(listbox).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(listbox).toBeHidden();
  });
});

test.describe("accessible names match the visible text (WCAG 2.5.3)", () => {
  test("the past-tours switch is named by its label and reports its state", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    await page.getByRole("button", { name: "Erweiterte Filter" }).click();

    const pastTours = page.getByRole("switch", { name: "Vergangene Touren anzeigen" });
    await expect(pastTours).toHaveAttribute("aria-checked", "false");
    await pastTours.click();
    await expect(pastTours).toHaveAttribute("aria-checked", "true");
  });

  test("'Mehr anzeigen' is named by its text and keeps keyboard focus", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/?showPast=true");
    const total = allYears.length * 12;
    await expect(resultCount(page)).toHaveAttribute("title", `${total} von ${total} Touren angezeigt`);

    const showMore = page.getByRole("button", { name: `Mehr anzeigen (20 von ${total})`, exact: true });
    await showMore.focus();
    await page.keyboard.press("Enter");

    const after = page.getByRole("button", { name: `Mehr anzeigen (40 von ${total})`, exact: true });
    await expect(after).toBeVisible();
    await expect(after).toBeFocused();
  });
});

test.describe("filter panel", () => {
  test("filter chips are at least 32 px high and wide on phones, for a thumb", async ({
    page,
    tourApi: _tourApi,
  }, testInfo) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    const chip = page.getByRole("group", { name: "Wochentag" }).getByRole("button", { name: "Mo (Montag)" });
    const isPhone = testInfo.project.name === "mobile";
    expect((await chip.boundingBox())?.height).toBe(isPhone ? 32 : 26);

    await page.getByRole("button", { name: "Erweiterte Filter" }).click();
    const slim = page.getByRole("group", { name: "Dauer (Tage)" }).getByRole("button", { name: "1 Tag" });
    const width = (await slim.boundingBox())?.width ?? 0;
    expect(width >= 32).toBe(isPhone);
  });

  test("keeps its state and the filters when switching between table and calendar", async ({
    page,
    tourApi: _tourApi,
  }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    const advanced = page.getByRole("button", { name: "Erweiterte Filter" });
    await advanced.click();
    await expect(advanced).toHaveAttribute("aria-expanded", "true");
    await page.getByRole("button", { name: "Hochtour" }).click();
    const countInTable = await resultCount(page).getAttribute("title");

    await page.getByRole("tab", { name: "Kalender" }).click();
    await expect(page.getByRole("button", { name: /^Tour öffnen: / }).first()).toBeVisible();
    await expect(advanced).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: "Hochtour" })).toHaveAttribute("aria-pressed", "true");
    await expect(resultCount(page)).toHaveAttribute("title", countInTable ?? "missing");
  });
});

test.describe("calendar range", () => {
  test("shows a tour on the last day of the last month with tours", async ({ page, tourApi: _tourApi }) => {
    const lastDay: Tour = {
      date: "Do 31. Dez.",
      start_date: `${nextYear}-12-31`,
      duration_days: 1,
      tour_type: "Wa",
      difficulty: "T2",
      group: ["Alle"],
      title: "Silvesterwanderung",
      leader: "Muster Max",
      status: "open",
      detail_url: `https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail&selected_jahr=${nextYear}&touren_nummer=9999`,
      isPast: false,
    };
    // Registered after the fixture's handler, so it takes precedence.
    await page.route("**/api/scrape?year=*", async (route) => {
      const year = new URL(route.request().url()).searchParams.get("year") ?? "";
      await route.fulfill({ json: { year, tours: year === String(nextYear) ? [lastDay] : [] } });
    });

    await page.goto("/?view=calendar");
    // FullCalendar wraps each entry in its own role="button" element, so take the first match.
    await expect(page.getByRole("button", { name: "Tour öffnen: Silvesterwanderung (Offen)" }).first()).toBeVisible();
  });
});

test.describe("loading state", () => {
  test("shows a table-shaped placeholder until the tours arrive, and announces the loading", async ({ page }) => {
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    // Hold every year's data back until the placeholder has been checked.
    await page.route("**/api/scrape?year=*", async (route) => {
      await gate;
      const year = new URL(route.request().url()).searchParams.get("year") ?? "";
      await route.fulfill({ json: { year, tours: [] } });
    });

    await page.goto("/");
    await expect(page.getByTestId("tours-skeleton")).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Touren werden geladen…" })).toBeAttached();

    release();
    await expect(page.getByTestId("tours-skeleton")).toBeHidden();
    await expect(page.getByText("Keine Touren gefunden.")).toBeVisible();
  });
});

test.describe("loading more years", () => {
  test("shows a note next to the count while past years load", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    await expect(page.getByTestId("loading-more")).toBeHidden();

    // Hold back the past years; the current and next year are already loaded.
    let release = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    await page.route("**/api/scrape?year=*", async (route) => {
      await gate;
      await route.fallback();
    });

    await page.getByRole("button", { name: "Erweiterte Filter" }).click();
    await page.getByRole("switch", { name: "Vergangene Touren anzeigen" }).click();
    await expect(page.getByTestId("loading-more")).toBeVisible();
    await expect(page.getByRole("status").filter({ hasText: "Weitere Touren werden geladen…" })).toBeAttached();

    release();
    const total = allYears.length * 12;
    await expect(resultCount(page)).toHaveAttribute("title", `${total} von ${total} Touren angezeigt`);
    await expect(page.getByTestId("loading-more")).toBeHidden();
  });
});
