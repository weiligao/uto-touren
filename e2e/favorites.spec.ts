import { expect, resultCount, test } from "./fixtures";

const EMPTY_HINT = "Du hast noch keine Favoriten. Markiere Touren mit dem Stern.";

test.describe("favorites", () => {
  test("a starred tour survives a reload and is all that 'Nur Favoriten' shows", async ({
    page,
    tourApi: _tourApi,
  }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    const stars = page.getByRole("button", { name: /^Favorit: / });
    const star = stars.first();
    const name = (await star.getAttribute("aria-label")) ?? "";
    const title = name.replace(/^Favorit: /, "");
    await expect(star).toHaveAttribute("aria-pressed", "false");

    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "true");

    await page.reload();
    await expect(page.getByRole("button", { name, exact: true })).toHaveAttribute("aria-pressed", "true");

    const onlyFavorites = page.getByRole("button", { name: "Nur Favoriten (1)" });
    await onlyFavorites.click();
    await expect(onlyFavorites).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/[?&]favorites=1\b/);
    await expect(stars).toHaveCount(1);
    await expect(page.getByRole("table")).toContainText(title);

    // Removing the last favorite leaves the hint, not "no matches".
    await page.getByRole("button", { name, exact: true }).click();
    await expect(page.getByText(EMPTY_HINT)).toBeVisible();
    await expect(page.getByRole("button", { name: "Nur Favoriten (0)" })).toBeVisible();
  });

  test("with only past favorites, the hint says how to show them instead of claiming there are none", async ({
    page,
    tourApi: _tourApi,
  }) => {
    // January of last year: past, and not loaded until past tours are shown. Tour
    // numbers in the fixtures are the year followed by the month index.
    const lastYear = new Date().getFullYear() - 1;
    await page.addInitScript((id) => localStorage.setItem("favorite-tours", JSON.stringify([id])), `${lastYear}0`);

    await page.goto("/?favorites=1");
    await expect(
      page.getByText(
        "Du hast keine kommenden Favoriten. Vergangene siehst du mit «Vergangene Touren anzeigen» unter «Erweiterte Filter».",
      ),
    ).toBeVisible();
    await expect(page.getByText(EMPTY_HINT)).toBeHidden();
    // The calendar shows the same hint, as it has no empty state of its own.
    await page.getByRole("tab", { name: "Kalender" }).click();
    await expect(page.getByText(/^Du hast keine kommenden Favoriten\./)).toBeVisible();
    await page.getByRole("tab", { name: "Tabelle" }).click();

    await page.getByRole("button", { name: "Erweiterte Filter" }).click();
    await page.getByRole("switch", { name: "Vergangene Touren anzeigen" }).click();
    await expect(page.getByRole("button", { name: `Favorit: Testtour ${lastYear}-01` })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.getByRole("button", { name: /^Favorit: / })).toHaveCount(1);
  });

  test("a tour starred in the calendar dialog is marked in its calendar entry", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/?view=calendar");
    const entry = page.getByRole("button", { name: /^Tour öffnen: / }).first();
    await entry.click();
    const dialog = page.getByRole("dialog");
    const star = dialog.getByRole("button", { name: /^Favorit: / });
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "true");

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: /^Tour öffnen: .+ \(Offen, Favorit\)$/ }).first()).toBeVisible();
  });

  test("the info button says favorites stay in this browser, and Escape closes it", async ({
    page,
    tourApi: _tourApi,
  }) => {
    await page.goto("/");
    await expect(resultCount(page)).toBeVisible();
    const info = page.getByRole("button", { name: "Wo werden Favoriten gespeichert?" });
    // Found through aria-controls: the stars' hover titles carry the same text. A live
    // region, so screen readers read the note when it opens.
    const note = page.locator(`[id="${await info.getAttribute("aria-controls")}"]`);
    await expect(note).toHaveAttribute("role", "status");
    await expect(note).toHaveText("");

    await info.click();
    await expect(info).toHaveAttribute("aria-expanded", "true");
    await expect(note).toHaveText(/^Favoriten werden nur in diesem Browser gespeichert/);
    await expect(note).toBeVisible();

    await info.press("Escape");
    await expect(note).toHaveText("");
    await expect(info).toHaveAttribute("aria-expanded", "false");
  });
});
