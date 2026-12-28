import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
/** App server with a seeded fake Redis, for pages that render tours on the server. */
const SEEDED_PORT = 3101;
const SEEDED_SPEC = /seeded\.spec\.ts/;
/** App server with a writable fake Redis, for accounts and sign-in. */
const ACCOUNTS_PORT = 3102;
const ACCOUNTS_SPEC = /accounts\.spec\.ts/;

/**
 * Claude Code's cloud sessions come with Chromium, but often an older build than the one
 * this Playwright version looks for, so point to it directly. Everywhere else (CI, your own
 * computer), Playwright uses the build that `npx playwright install chromium` downloads.
 */
const CLOUD_SESSION_CHROMIUM = "/opt/pw-browsers/chromium";
const isCloudSession = process.env.CLAUDE_CODE_REMOTE === "true";

/**
 * Browser tests (Playwright) against a production build.
 *
 * The app servers run with scraping disabled and never see production Redis, so these
 * tests can't write to it or send requests to sac-uto.ch. On the main server there is
 * no Redis, and the browser's requests for tour data are answered with generated
 * fixtures (see e2e/fixtures.ts). A second server reads a fake, read-only Redis with
 * seeded tours, for pages that render tours on the server, and a third keeps accounts
 * in a fake, writable Redis (see e2e/start-servers.mjs).
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "de-CH",
    timezoneId: "Europe/Zurich",
    trace: "retain-on-failure",
    launchOptions: isCloudSession ? { executablePath: CLOUD_SESSION_CHROMIUM } : {},
  },
  projects: [
    { name: "desktop", testIgnore: [SEEDED_SPEC, ACCOUNTS_SPEC], use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", testIgnore: [SEEDED_SPEC, ACCOUNTS_SPEC], use: { ...devices["Pixel 7"] } },
    {
      name: "seeded-desktop",
      testMatch: SEEDED_SPEC,
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${SEEDED_PORT}` },
    },
    {
      name: "seeded-mobile",
      testMatch: SEEDED_SPEC,
      use: { ...devices["Pixel 7"], baseURL: `http://localhost:${SEEDED_PORT}` },
    },
    {
      name: "accounts-desktop",
      testMatch: ACCOUNTS_SPEC,
      use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${ACCOUNTS_PORT}` },
    },
    {
      name: "accounts-mobile",
      testMatch: ACCOUNTS_SPEC,
      use: { ...devices["Pixel 7"], baseURL: `http://localhost:${ACCOUNTS_PORT}` },
    },
    // Dark mode: the axe scans again, so contrast is checked in both color schemes.
    {
      name: "dark-desktop",
      testMatch: /accessibility\.spec\.ts/,
      use: { ...devices["Desktop Chrome"], colorScheme: "dark" },
    },
    {
      name: "dark-seeded-desktop",
      testMatch: SEEDED_SPEC,
      use: { ...devices["Desktop Chrome"], colorScheme: "dark", baseURL: `http://localhost:${SEEDED_PORT}` },
    },
  ],
  webServer: {
    command: "npm run build && node e2e/start-servers.mjs",
    url: `http://localhost:${PORT}/mcp`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: {
      // Values set here take precedence over .env.local, so no real credentials load.
      KV_REST_API_URL: "",
      KV_REST_API_TOKEN: "",
      KV_REST_API_READ_ONLY_TOKEN: "",
      SCRAPE_DISABLED: "1",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
