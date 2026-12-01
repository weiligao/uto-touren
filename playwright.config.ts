import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/**
 * Browser tests (Playwright) against a production build.
 *
 * The app server runs with no Redis and with scraping disabled, so these tests can
 * never write to production Redis or send requests to sac-uto.ch. The browser's
 * requests for tour data are answered with generated fixtures (see e2e/fixtures.ts).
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
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run build && npm run start -- --port ${PORT}`,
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
