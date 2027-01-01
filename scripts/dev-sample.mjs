// `npm run dev:sample`: the dev server with the sample tours of the browser tests
// (e2e/sample-redis.mjs) in an in-memory stand-in for Redis. Nothing to set up, no secrets,
// no requests to sac-uto.ch; accounts and favorites are gone when it stops.

import { spawn } from "node:child_process";
import { createFakeUpstash } from "../e2e/fake-upstash.ts";
import { REDIS_TOKEN, seed, serveFakeUpstash } from "../e2e/sample-redis.mjs";

const REDIS_PORT = 3197;

/** The sample covers about half a year; the other years the app asks for are empty instead of failing to load. */
const nextYear = new Date().getFullYear() + 1;
const emptyYears = Array.from({ length: nextYear - 2012 }, (_, i) => [`uto-touren:${nextYear - i}`, "[]"]);

const redis = serveFakeUpstash(REDIS_PORT, createFakeUpstash({ seed: new Map([...emptyYears, ...seed]) }));

const next = spawn("npx", ["next", "dev"], {
  stdio: "inherit",
  env: {
    ...process.env,
    // Values set here take precedence over .env.local, so it never reaches production Redis.
    KV_REST_API_URL: `http://localhost:${REDIS_PORT}`,
    KV_REST_API_TOKEN: REDIS_TOKEN,
    KV_REST_API_READ_ONLY_TOKEN: "",
    SCRAPE_DISABLED: "1",
    AUTH_SECRET: "sample-auth-secret",
  },
});
next.on("exit", (code) => {
  redis.close();
  process.exit(code ?? 0);
});
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => next.kill(signal));
}
