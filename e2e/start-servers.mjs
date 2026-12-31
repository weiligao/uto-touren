// Starts what the browser tests need, after `npm run build` (see playwright.config.ts):
//
//   :3100  the app with no Redis: pages render no tours on the server, and tests answer
//          the browser's tour requests themselves (e2e/fixtures.ts).
//   :3101  the app with a seeded cache, for testing pages that render tours on the
//          server (e2e/seeded.spec.ts). Its Redis is the fake below.
//   :3102  the app with a writable, empty fake Redis, for accounts and sign-in
//          (e2e/accounts.spec.ts).
//   :3199  a fake Upstash Redis REST API that serves SEEDED_TOURS read-only.
//   :3198  a writable fake Upstash Redis REST API for :3102.
//
// All app servers run with SCRAPE_DISABLED=1 (set by the Playwright config), so a
// cache miss never reaches sac-uto.ch.

import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { createFakeUpstash } from "./fake-upstash.ts";

const REDIS_PORT = 3199;
const ACCOUNTS_REDIS_PORT = 3198;
const REDIS_TOKEN = "e2e";
const DAY = 24 * 60 * 60 * 1000;
const STATUSES = ["open", "full_or_cancelled", "not_yet_open", "unknown"];

/** YYYY-MM-DD of today plus `days`, in UTC (whole days ahead, so the zone doesn't matter). */
function isoInDays(days) {
  return new Date(Date.now() + days * DAY).toISOString().slice(0, 10);
}

function tour(days, tourType, title, i) {
  const start = isoInDays(days);
  return {
    // The cache validator (isTour in src/server/tours.ts) requires a non-empty label.
    date: start,
    start_date: start,
    duration_days: 1 + (i % 2),
    tour_type: tourType,
    difficulty: tourType === "Wa" ? "T3" : "WS",
    group: ["Alle"],
    title,
    leader: "Muster Max",
    status: STATUSES[i % STATUSES.length],
    detail_url: `https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail&touren_nummer=e2e-${tourType}-${i}`,
    isPast: false,
  };
}

/**
 * Upcoming tours, 7 to 180 days ahead, so they always fall in the current or next year.
 * 25 Skitouren: more than one page of the home page's table. e2e/seeded.spec.ts looks
 * for these titles.
 */
const SEEDED_TOURS = [
  ...Array.from({ length: 25 }, (_, i) => tour(7 + i * 7, "Sk", `Seeded Skitour ${String(i + 1).padStart(2, "0")}`, i)),
  ...Array.from({ length: 3 }, (_, i) => tour(10 + i * 30, "Wa", `Seeded Wanderung ${i + 1}`, i)),
  tour(14, "JS", "Seeded Jugend-Skitour", 0),
  tour(45, "JK", "Seeded Jugend-Klettern", 1),
  // In the past: the server must leave it out of the upcoming views.
  { ...tour(-3, "Sk", "Seeded vergangene Skitour", 0), isPast: true },
];

/** Tours by year. */
const byYear = new Map();
for (const t of SEEDED_TOURS) {
  const year = t.start_date.slice(0, 4);
  byYear.set(year, [...(byYear.get(year) ?? []), t]);
}

/** The cache stores each year's tours as JSON under its key in src/server/keys.ts. */
const seed = new Map([...byYear].map(([year, tours]) => [`uto-touren:${year}`, JSON.stringify(tours)]));

/** Serve a fake Upstash REST API on a port (see e2e/fake-upstash.ts). */
function serveFakeUpstash(port, fake) {
  const server = createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      const reply = (status, json) => {
        res.writeHead(status, { "content-type": "application/json" });
        res.end(JSON.stringify(json));
      };
      if (req.headers.authorization !== `Bearer ${REDIS_TOKEN}`) {
        reply(401, { error: "Unauthorized" });
        return;
      }
      const { status, json } = fake.handle(req.url ?? "/", body, req.headers["upstash-encoding"] === "base64");
      reply(status, json);
    });
  });
  server.listen(port);
  return server;
}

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
