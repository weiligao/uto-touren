// Starts what the browser tests need, after `npm run build` (see playwright.config.ts):
//
//   :3100  the app with no Redis: pages render no tours on the server, and tests answer
//          the browser's tour requests themselves (e2e/fixtures.ts).
//   :3101  the app with a seeded cache, for testing pages that render tours on the
//          server (e2e/seeded.spec.ts). Its Redis is the fake below.
//   :3102  the app with a writable, empty fake Redis, for accounts and sign-in
//          (e2e/accounts.spec.ts).
//   :3199  a fake Upstash Redis REST API that serves the sample tours (e2e/sample-redis.mjs) read-only.
//   :3198  a writable fake Upstash Redis REST API for :3102.
//
// All app servers run with SCRAPE_DISABLED=1 (set by the Playwright config), so a
// cache miss never reaches sac-uto.ch.

import { spawn } from "node:child_process";
import { createFakeUpstash } from "./fake-upstash.ts";
import { REDIS_TOKEN, seed, serveFakeUpstash } from "./sample-redis.mjs";

const REDIS_PORT = 3199;
const ACCOUNTS_REDIS_PORT = 3198;

// Read-only, like the read-only token: a write here would mean a page wrote to the cache.
const seededRedis = serveFakeUpstash(REDIS_PORT, createFakeUpstash({ seed, readOnly: true }));
// Writable and empty, for accounts: sessions, passkeys and favorites live here.
const accountsRedis = serveFakeUpstash(ACCOUNTS_REDIS_PORT, createFakeUpstash());

const children = [
  spawn("npx", ["next", "start", "--port", "3100"], { stdio: "inherit" }),
  spawn("npx", ["next", "start", "--port", "3101"], {
    stdio: "inherit",
    env: { ...process.env, KV_REST_API_URL: `http://localhost:${REDIS_PORT}`, KV_REST_API_TOKEN: REDIS_TOKEN },
  }),
  spawn("npx", ["next", "start", "--port", "3102"], {
    stdio: "inherit",
    env: {
      ...process.env,
      KV_REST_API_URL: `http://localhost:${ACCOUNTS_REDIS_PORT}`,
      KV_REST_API_TOKEN: REDIS_TOKEN,
      AUTH_SECRET: "e2e-auth-secret",
      GOOGLE_CLIENT_ID: "e2e-client-id",
      GOOGLE_CLIENT_SECRET: "e2e-client-secret",
    },
  }),
];

function shutdown(code) {
  for (const child of children) {
    child.kill("SIGTERM");
  }
  seededRedis.close();
  accountsRedis.close();
  process.exit(code);
}
for (const child of children) {
  child.on("exit", (code) => shutdown(code ?? 1));
}
process.on("SIGTERM", () => shutdown(0));
process.on("SIGINT", () => shutdown(0));
