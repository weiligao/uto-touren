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
});
