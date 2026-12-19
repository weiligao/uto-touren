import AxeBuilder from "@axe-core/playwright";
import type { CDPSession, Page } from "@playwright/test";
import { expect, resultCount, test, WCAG_TAGS } from "./fixtures";

// Runs against the app server with a writable fake Redis (e2e/start-servers.mjs), so
// accounts, sessions and passkeys are really stored. Passkeys come from Chromium's
// virtual authenticator, which answers WebAuthn prompts without a dialog.

test.beforeAll(async ({ request }) => {
  // The launcher starts this server alongside the main one; wait until it answers.
  await expect.poll(async () => (await request.get("/mcp").catch(() => null))?.status(), { timeout: 30_000 }).toBe(200);
});

/** A platform authenticator (like Touch ID) that approves every prompt. */
async function addAuthenticator(page: Page): Promise<{ cdp: CDPSession; authenticatorId: string }> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  const { authenticatorId } = await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  return { cdp, authenticatorId };
}

const header = (page: Page) => page.getByRole("banner");

async function createAccount(page: Page, next = "/mcp") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByRole("button", { name: "Konto mit Passkey erstellen" }).click();
  await expect(page).toHaveURL(next);
  await expect(header(page).getByRole("link", { name: /^(Konto|Account)$/ })).toBeVisible();
}

test("creates an account with a passkey, signs out, and signs in again", async ({ page }) => {
  await addAuthenticator(page);
  await createAccount(page, "/en/mcp");

  await page.goto("/account");
  await expect(page.getByRole("listitem").filter({ hasText: /^Passkey vom / })).toHaveCount(1);
  await expect(page.getByText("Dein Konto ist nicht mit Google verknüpft.")).toBeVisible();

  await page.getByRole("button", { name: "Abmelden" }).click();
  await expect(page).toHaveURL("/");
  await expect(header(page).getByRole("link", { name: "Anmelden" })).toBeVisible();

  await page.goto("/login?next=/mcp");
  await page.getByRole("button", { name: "Mit Passkey anmelden" }).click();
  await expect(page).toHaveURL("/mcp");
  await expect(header(page).getByRole("link", { name: "Konto" })).toBeVisible();
});

test("adds a passkey on another device, and keeps the last sign-in method", async ({ page }) => {
  const first = await addAuthenticator(page);
  await createAccount(page);
  await page.goto("/account");
  const passkeys = page.getByRole("listitem").filter({ hasText: /^Passkey vom / });

  // The only method can't be removed.
  await expect(page.getByRole("button", { name: /^Passkey vom .* entfernen$/ })).toHaveCount(0);

  // This device already has one.
  await page.getByRole("button", { name: "Passkey auf diesem Gerät hinzufügen" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Auf diesem Gerät ist schon ein Passkey für dein Konto.",
  );

  // Another device: the first authenticator is gone, a new one answers.
  await first.cdp.send("WebAuthn.removeVirtualAuthenticator", { authenticatorId: first.authenticatorId });
  await addAuthenticator(page);
  await page.getByRole("button", { name: "Passkey auf diesem Gerät hinzufügen" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Passkey hinzugefügt." })).toBeVisible();
  await expect(passkeys).toHaveCount(2);

  await page
    .getByRole("button", { name: /^Passkey vom .* entfernen$/ })
    .first()
    .click();
  await expect(page.getByRole("status").filter({ hasText: "Passkey entfernt." })).toBeVisible();
  await expect(passkeys).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Passkey vom .* entfernen$/ })).toHaveCount(0);
});

test("deletes the account after confirming, so its passkey no longer signs in", async ({ page }) => {
  await addAuthenticator(page);
  await createAccount(page);
  await page.goto("/account");

  await page.getByRole("button", { name: "Konto löschen" }).click();
  await page.getByRole("button", { name: "Abbrechen" }).click();
  await page.getByRole("button", { name: "Konto löschen" }).click();
  await page.getByRole("button", { name: "Endgültig löschen" }).click();
  await expect(page).toHaveURL("/");
  await expect(header(page).getByRole("link", { name: "Anmelden" })).toBeVisible();

  await page.goto("/login");
  await page.getByRole("button", { name: "Mit Passkey anmelden" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Die Anmeldung hat nicht geklappt. Versuche es noch einmal.",
  );
});

test("the account page sends signed-out visitors to sign in, and back after", async ({ page }) => {
  await page.goto("/en/account");
  await expect(page).toHaveURL("/en/login?next=%2Fen%2Faccount");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in");
});

test("signing in with Google asks Google for the account ID only", async ({ page }) => {
  await page.goto("/login?next=/mcp");
  const href = await page.getByRole("link", { name: "Mit Google anmelden" }).getAttribute("href");
  expect(href).toBe("/api/auth/google?next=%2Fmcp");

  // Read the redirect without following it, so the test never contacts Google.
  const response = await page.request.get(href ?? "", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  const url = new URL(response.headers().location ?? "");
  expect(url.origin).toBe("https://accounts.google.com");
  expect(url.searchParams.get("scope")).toBe("openid");
  expect(url.searchParams.get("redirect_uri")).toBe("http://localhost:3102/api/auth/google/callback");
});

test("a Google callback that doesn't match the flow ends on the sign-in page with a message", async ({ page }) => {
  await page.goto("/api/auth/google/callback?code=x&state=forged");
  await expect(page).toHaveURL("/login?error=google");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText(
    "Die Anmeldung mit Google hat nicht geklappt. Versuche es noch einmal.",
  );
});

test("refuses account changes sent from another site", async ({ request }) => {
  const response = await request.post("/api/auth/passkey/register/options", {
    headers: { origin: "https://evil.test" },
  });
  expect(response.status()).toBe(403);
});

test("the account page has no WCAG 2.2 AA violations detected by axe", async ({ page }) => {
  await addAuthenticator(page);
  await createAccount(page);
  await page.goto("/account");
  await expect(page.getByRole("button", { name: "Abmelden" })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  expect(violations.map((v) => `${v.id} (${v.impact}): ${v.help}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

test.describe("favorites in the account", () => {
  const EMPTY_HINT = "Du hast noch keine Favoriten. Markiere Touren mit dem Stern.";

  test("are saved in the account: they survive a reload, signing out hides them, signing in brings them back", async ({
    page,
    tourApi: _tourApi,
  }) => {
    await addAuthenticator(page);
    await createAccount(page, "/");
    await expect(resultCount(page)).toBeVisible();
    const stars = page.getByRole("button", { name: /^Favorit: / });
    const name = (await stars.first().getAttribute("aria-label")) ?? "";
    const star = page.getByRole("button", { name, exact: true });
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "true");

    await page.reload();
    await expect(star).toHaveAttribute("aria-pressed", "true");
    const onlyFavorites = page.getByRole("button", { name: "Nur Favoriten (1)" });
    await onlyFavorites.click();
    await expect(page).toHaveURL(/[?&]favorites=1\b/);
    await expect(stars).toHaveCount(1);

    // Signed out, the list asks to sign in; signed in again, the favorite is back.
    await page.goto("/account");
    await page.getByRole("button", { name: "Abmelden" }).click();
    await expect(header(page).getByRole("link", { name: "Anmelden" })).toBeVisible();
    await page.goto("/?favorites=1");
    await expect(page.getByText("Melde dich an, um deine Favoriten zu sehen.")).toBeVisible();
    await page.getByRole("link", { name: "Anmelden" }).last().click();
    await page.getByRole("button", { name: "Mit Passkey anmelden" }).click();
    await expect(page).toHaveURL(/\/\?favorites=1$/);
    await expect(star).toHaveAttribute("aria-pressed", "true");

    // Removing the last favorite leaves the hint, not "no matches".
    await star.click();
    await expect(page.getByText(EMPTY_HINT)).toBeVisible();
    await expect(page.getByRole("button", { name: "Nur Favoriten (0)" })).toBeVisible();
  });

  test("with only past favorites, the hint says how to show them", async ({ page, tourApi: _tourApi }) => {
    await addAuthenticator(page);
    await createAccount(page);
    // January of last year: past, and not loaded until past tours are shown. Tour
    // numbers in the fixtures are the year followed by the month index.
    const lastYear = new Date().getFullYear() - 1;
    const res = await page.request.put(`/api/favorites/${lastYear}0`, { headers: { origin: "http://localhost:3102" } });
    expect(res.status()).toBe(200);

    await page.goto("/?favorites=1");
    await expect(page.getByText(/^Du hast keine kommenden Favoriten\. Vergangene siehst du mit/)).toBeVisible();
    await page.getByRole("tab", { name: "Kalender" }).click();
    await expect(page.getByText(/^Du hast keine kommenden Favoriten\./)).toBeVisible();
    await page.getByRole("tab", { name: "Tabelle" }).click();

    await page.getByRole("button", { name: "Erweiterte Filter" }).click();
    await page.getByRole("switch", { name: "Vergangene Touren anzeigen" }).click();
    await expect(page.getByRole("button", { name: `Favorit: Testtour ${lastYear}-01` })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  test("a tour starred in the calendar dialog is marked in its calendar entry", async ({ page, tourApi: _tourApi }) => {
    await addAuthenticator(page);
    await createAccount(page, "/?view=calendar");
    await page
      .getByRole("button", { name: /^Tour öffnen: / })
      .first()
      .click();
    const dialog = page.getByRole("dialog");
    const star = dialog.getByRole("button", { name: /^Favorit: / });
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "true");

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: /^Tour öffnen: .+ \(Offen, Favorit\)$/ }).first()).toBeVisible();
  });

  test("favorites v1.28 kept in the browser move into the account at sign-in", async ({ page, tourApi: _tourApi }) => {
    const thisYear = new Date().getFullYear();
    const id = `${thisYear + 1}0`; // January of next year: upcoming.
    await page.addInitScript(
      (value) => {
        if (!sessionStorage.getItem("seeded")) {
          localStorage.setItem("favorite-tours", value);
          sessionStorage.setItem("seeded", "1");
        }
      },
      JSON.stringify([id]),
    );
    await addAuthenticator(page);
    await createAccount(page, "/?favorites=1");

    await expect(page.getByRole("button", { name: "Nur Favoriten (1)" })).toBeVisible();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("favorite-tours"))).toBeNull();
  });
});
