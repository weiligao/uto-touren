import { expect, resultCount, test } from "./fixtures";

// Every page except home has the logo in its header band, linking to the home page.
for (const path of ["/privacy", "/legal", "/mcp", "/touren/skitouren"]) {
  test(`the logo on ${path} leads to the home page`, async ({ page, tourApi: _tourApi }) => {
    await page.goto(path);
    const homeLink = page.getByRole("banner").getByRole("link", { name: "UtoTouren – Startseite" });
    await homeLink.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/$/);
    await expect(resultCount(page)).toBeVisible();
  });
}

test("the home page logo is not a link to itself", async ({ page, tourApi: _tourApi }) => {
  await page.goto("/");
  await expect(page.getByRole("banner").getByRole("link")).toHaveCount(0);
});
