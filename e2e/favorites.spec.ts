import { expect, resultCount, test } from "./fixtures";

// Signed out (the main app server has no Redis, so no one can sign in here). Favorites
// of a signed-in account are tested in e2e/accounts.spec.ts.

test.describe("favorites, signed out", () => {
  test("a star asks to sign in, with a link back to this page, and stays empty", async ({
    page,
    tourApi: _tourApi,
  }) => {
    await page.goto("/?types=Sk");
    await expect(resultCount(page)).toBeVisible();
    const star = page.getByRole("button", { name: /^Favorit: / }).first();
    await star.click();

    const notice = page.getByRole("status").filter({ hasText: "Melde dich an, um Favoriten zu speichern." });
    await expect(notice).toBeVisible();
    await expect(notice.getByRole("link", { name: "Melde dich an" })).toHaveAttribute(
      "href",
      "/login?next=%2F%3Ftypes%3DSk",
    );
    await expect(star).toHaveAttribute("aria-pressed", "false");

    await notice.getByRole("button", { name: "Hinweis schliessen" }).click();
    await expect(notice).toBeHidden();
  });

  test("'Nur Favoriten' asks to sign in instead of showing no matches", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/?favorites=1");
    await expect(page.getByText("Melde dich an, um deine Favoriten zu sehen.")).toBeVisible();
    await page.getByRole("tab", { name: "Kalender" }).click();
    await expect(page.getByText("Melde dich an, um deine Favoriten zu sehen.")).toBeVisible();
  });

  test("the star in the calendar dialog asks to sign in inside the dialog", async ({ page, tourApi: _tourApi }) => {
    await page.goto("/?view=calendar");
    await page
      .getByRole("button", { name: /^Tour öffnen: / })
      .first()
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Favorit", exact: true }).click();

    // Inside the dialog, where focus is kept, so its link can be reached.
    await expect(dialog.getByRole("link", { name: "Melde dich an" })).toBeVisible();
    // The notice goes with the dialog.
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Melde dich an, um Favoriten zu speichern.")).toHaveCount(0);
  });
});
