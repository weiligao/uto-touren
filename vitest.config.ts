import { resolve } from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
      // `server-only` throws outside Next's server build; unit tests run server code directly.
      "server-only": resolve(__dirname, "node_modules/server-only/empty.js"),
    },
  },
  test: {
    // Unit tests only; browser tests in e2e/ run with Playwright (npm run test:e2e).
    include: ["src/**/*.test.{ts,tsx}"],
    // Cloud sessions set SCRAPE_DISABLED=1, which would turn off the code under test.
    // Tests mock `fetch`; those that cover the disabled mode set the variable themselves.
    env: { SCRAPE_DISABLED: "" },
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/app/globals.css"],
      // Floors a little below the current coverage of the logic layers, so it can't
      // quietly drop. Pages and components are covered by the browser tests (e2e/)
      // instead and have no floor here. Raise these as coverage improves.
      // Line floors count formatted lines: Prettier puts one-line blocks on several lines.
      thresholds: {
        "src/lib/**": { lines: 92, branches: 92, functions: 93, statements: 91 },
        "src/server/**": { lines: 88, branches: 77, functions: 91, statements: 87 },
      },
    },
  },
});
