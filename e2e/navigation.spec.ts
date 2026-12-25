import { expect, resultCount, test } from "./fixtures";

// Every page except home has the logo in its header band, linking to the home page.
for (const path of ["/privacy", "/legal", "/mcp", "/tours/ski-tours"]) {
  test(`the logo on ${path} leads to the home page`, async ({ page, tourApi: _tourApi }) => {
    await page.goto(path);
    const homeLink = page.getByRole("banner").getByRole("link", { name: "UtoTouren – Startseite" });
    await homeLink.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/$/);
    await expect(resultCount(page)).toBeVisible();
  });
}

// Pages without tours also get a visible text link back, above their title: the logo
// alone isn't an obvious way home.
for (const path of ["/privacy", "/legal", "/mcp"]) {
  test(`${path} has a visible link back to the home page above its title`, async ({ page, tourApi: _tourApi }) => {
    await page.goto(path);
    const backLink = page.getByRole("main").getByRole("link", { name: "Zurück zu UtoTouren" });
    await expect(backLink).toBeVisible();

    // Before the title, so it is the first thing in the content (and in tab order).
    const before = await backLink.evaluate((link) => {
      const title = document.querySelector("main h1");
      return title !== null && Boolean(link.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
    expect(before).toBe(true);

    await backLink.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/$/);
    await expect(resultCount(page)).toBeVisible();
  });
}

test("the home page logo is not a link to itself", async ({ page, tourApi: _tourApi }) => {
  await page.goto("/");
  // The header band's only links are the sign-in link and the language switch.
  const links = page.getByRole("banner").getByRole("link");
  await expect(links).toHaveCount(2);
  await expect(links.nth(0)).toHaveAccessibleName("Anmelden");
  await expect(links.nth(1)).toHaveAccessibleName("English");
});

// On a 320 px wide screen the name and the links don't fit in one row: the links wrap below.
test("the header links don't overlap the name on a narrow phone", async ({ page, tourApi: _tourApi }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/privacy");
  const header = page.getByRole("banner");
  const name = await header.getByRole("link", { name: "UtoTouren – Startseite" }).boundingBox();
  const signIn = await header.getByRole("link", { name: "Anmelden" }).boundingBox();
  if (!name || !signIn) {
    throw new Error("The name or the sign-in link is not visible");
  }
  const sideBySide = signIn.x >= name.x + name.width;
  const below = signIn.y >= name.y + name.height;
  expect(sideBySide || below).toBe(true);
});
