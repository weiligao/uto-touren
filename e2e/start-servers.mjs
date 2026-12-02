// Starts what the browser tests need, after `npm run build` (see playwright.config.ts):
//
//   :3100  the app with no Redis: pages render no tours on the server, and tests answer
//          the browser's tour requests themselves (e2e/fixtures.ts).
//   :3101  the app with a seeded cache, for testing pages that render tours on the
//          server (e2e/seeded.spec.ts). Its Redis is the fake below.
//   :3199  a fake Upstash Redis REST API that serves SEEDED_TOURS read-only.
//
// Both app servers run with SCRAPE_DISABLED=1 (set by the Playwright config), so a
// cache miss never reaches sac-uto.ch.

import { spawn } from "node:child_process";
import { createServer } from "node:http";

const REDIS_PORT = 3199;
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

/** The cache stores each year's tours under the year as key (src/server/tours.ts). */
const byYear = new Map();
for (const t of SEEDED_TOURS) {
  const year = t.start_date.slice(0, 4);
  byYear.set(year, [...(byYear.get(year) ?? []), t]);
}

/** Result of one command, or an error for anything but GET (the fake is read-only). */
function run([command, key], base64) {
  if (String(command).toLowerCase() !== "get") {
    // A write here would mean a page wrote to the cache.
    return { error: `ERR command not supported by the e2e fake: ${command}` };
  }
  const tours = byYear.get(String(key));
  const json = tours ? JSON.stringify(tours) : null;
  return { result: json !== null && base64 ? Buffer.from(json).toString("base64") : json };
}

/**
 * Fake Upstash REST API: `POST /` with one command (`["get", key]`), or `POST /pipeline`
 * with several (`[["get", a], ["get", b]]`), which the client uses to batch reads.
 */
const redis = createServer((req, res) => {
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
    const base64 = req.headers["upstash-encoding"] === "base64";
    const parsed = JSON.parse(body || "[]");
    if (Array.isArray(parsed[0])) {
      reply(
        200,
        parsed.map((command) => run(command, base64)),
      );
      return;
    }
    const result = run(parsed, base64);
    reply(result.error ? 400 : 200, result);
  });
});
redis.listen(REDIS_PORT);

const children = [
  spawn("npx", ["next", "start", "--port", "3100"], { stdio: "inherit" }),
  spawn("npx", ["next", "start", "--port", "3101"], {
    stdio: "inherit",
    env: { ...process.env, KV_REST_API_URL: `http://localhost:${REDIS_PORT}`, KV_REST_API_TOKEN: REDIS_TOKEN },
  }),
];

function shutdown(code) {
  for (const child of children) {
    child.kill("SIGTERM");
  }
  redis.close();
  process.exit(code);
}
for (const child of children) {
  child.on("exit", (code) => shutdown(code ?? 1));
}
process.on("SIGTERM", () => shutdown(0));
process.on("SIGINT", () => shutdown(0));
