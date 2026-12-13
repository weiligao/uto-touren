# Architecture

How UtoTouren works. The rules for changing code, with a file-by-file map of the layers, are in [AGENTS.md](../AGENTS.md); setup and scripts in [CONTRIBUTING.md](../CONTRIBUTING.md).

## Principles

- **sac-uto.ch is contacted as little as possible.** Tour lists come from the cache; only the nightly job and a visitor's request for an uncached year (behind a lock) scrape. Tests and builds never send requests to it.
- **Past tours don't change, so they are cached for good;** the current and next year are refreshed nightly.
- **Only production is public.** Previews and the dev server use a read-only Redis token, so they can't write to production data.

## Stack

- [Next.js](https://nextjs.org) 16 (App Router), [React](https://react.dev) 19 and [TypeScript](https://www.typescriptlang.org) (strict)
- [Tailwind CSS](https://tailwindcss.com) v4
- [FullCalendar](https://fullcalendar.io) for the month calendar
- [cheerio](https://cheerio.js.org) for HTML parsing
- [Upstash Redis](https://upstash.com) for persistent serverless cache and rate limiting
- [mcp-handler](https://github.com/vercel/mcp-handler), the [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) and [zod](https://zod.dev) for the MCP endpoint
- [Vercel Analytics](https://vercel.com/docs/analytics) and [Speed Insights](https://vercel.com/docs/speed-insights) for usage and performance monitoring

Tooling:

- [Vitest](https://vitest.dev) and [Testing Library](https://testing-library.com) for unit and component tests
- [Playwright](https://playwright.dev) with [axe](https://github.com/dequelabs/axe-core) for browser and accessibility tests
- [ESLint](https://eslint.org), [Prettier](https://prettier.io), [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) (layering rules) and [knip](https://knip.dev) (unused code)
- [lefthook](https://lefthook.dev) for git hooks, [release-please](https://github.com/googleapis/release-please) for releases

## Code layers

Three layers, enforced by dependency-cruiser (`.dependency-cruiser.cjs`); [AGENTS.md](../AGENTS.md) lists what is in each:

- `src/lib/`: pure logic that runs anywhere: filtering, dates, calendar export, URL state, UI text.
- `src/server/`: server-only code: the tour cache (`tours.ts`), the scraper and parser (`scrape/`), tour detail pages, Redis, rate limits, MCP tools.
- `src/app/`: routes, pages and components, in German at the root and in English under `/en`.

## Request flow

```mermaid
flowchart LR
  B[Browser: table, calendar] -->|one year| S[/api/scrape/]
  AI[AI assistant] --> M[/api/mcp/]
  B -->|calendar export| TD[/api/tour-detail/]
  S --> MEM[(Server memory)]
  M -->|cache only| MEM
  MEM -. miss .-> R[(Upstash Redis)]
  R -. miss, only from /api/scrape .-> L{Per-year lock}
  L -->|free| SAC[sac-uto.ch]
  L -->|taken| E[503 with Retry-After]
  TD -->|known tours only, cached a day| SAC
```

1. The home page renders the upcoming tours of the current and next year on the server; the browser then loads only the years the view needs from `/api/scrape`.
2. Each year is answered from server memory, then Redis. Only a year missing from both is scraped, at most once per 10 minutes, and never with the read-only token.
3. Responses are cached on Vercel's CDN (see [Data storage](#data-storage)).

## Background jobs

```mermaid
flowchart TD
  C[Vercel Cron, nightly] --> W[/api/cron/warm-cache/]
  W --> Q{Backfill complete?}
  Q -->|no| BF[Next pending years, 2013 to next year]
  Q -->|yes| RU[Current and next year, and the previous year until it is stored for good]
  BF --> SAC[sac-uto.ch]
  RU --> SAC
  SAC -->|replaceCachedTours| R[(Upstash Redis)]
  H[GitHub Actions, daily] --> HC[/api/health/]
  HC -->|age of current and next year| R
```

### Initial backfill

On first deployment, the cron job scrapes historical tours from 2013 to current+1 year. This is chunked across multiple cron invocations to prevent timeout. Per-year completion is tracked in Redis, enabling resumable backfill.

**Track progress** via status endpoint:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://uto-touren.vercel.app/api/cron/warm-cache?status=check"
```

Response includes `pendingHistoricalYears` and `fullScrapeComplete` flag.

### Regular updates

Once backfill completes (global flag set), cron switches to **regular-update mode**: scrapes the current and next calendar year on each invocation to capture newly-added or modified tours.

### Cron schedule

Configured in `vercel.json`. See that file for the exact schedule.

## Data storage

Cached tour data uses a year-dependent TTL in Redis:

- **Current and next year**: 7-day TTL. These years change frequently and are refreshed daily by cron; the TTL provides a fallback window if a scrape fails.
- **Historical years**: no TTL (cached permanently). Past tour data is immutable, so it never expires and is not lost if a scrape later returns incomplete results.

When the calendar year rolls over, the nightly job also scrapes the previous year while its entry still has a TTL (or has expired). That write stores it with no TTL, moving it to permanent storage, and later runs skip it.

`GET /api/scrape` responses are also cached on Vercel's CDN: 1 hour for the current and next year (`s-maxage=3600`), 7 days for past years. Errors are never cached.

## External sources

sac-uto.ch is the only source: the public tour listing of SAC-Sektion Uto and each tour's detail page.

### Where sac-uto.ch is contacted

Two switches decide it. **Read-only mode** is automatic: with `KV_REST_API_READ_ONLY_TOKEN` set, previews and `npm run dev` use that token, and `scrapeTours` refuses to scrape because the result couldn't be stored. **`SCRAPE_DISABLED=1`** is set by hand and stops every request to sac-uto.ch, including tour detail pages; it is also the emergency stop for production.

| Environment | Redis | Read-only mode | `SCRAPE_DISABLED` | Tour lists scraped | Tour detail pages fetched |
|---|---|---|---|---|---|
| Production | Read-write token | No | Not set | Nightly cron job; a visitor's request for an uncached year (behind a lock) | Yes |
| Preview | Read-only token | Yes | Not set | No | Yes |
| `npm run dev` with the read-only token | Read-only token | Yes | Not set | No | Yes |
| `npm run dev` with `SCRAPE_DISABLED=1` | None | No | `1` | No | No |
| `npm run dev` with nothing set (avoid) | None | No | Not set | Yes, on every restart | Yes |
| Browser tests (`npm run test:e2e`) | None, or a local fake | No | `1` | No | No |
| Unit tests, builds | Mocked or none | No | Not set | No (`fetch` is mocked; no page renders tours at build time) | No |

Tour detail pages are fetched only for tours already in the cache, and each is cached (`tour-detail.ts`), the same in every environment.

## API endpoints

| Use case | Endpoint | Access | What it does |
|---|---|---|---|
| Get one year's tours (what the website calls) | `GET /api/scrape?year=YYYY` | Public | Answers from the memory or Redis cache. Scrapes sac-uto.ch only when the year isn't cached (at most once per year per 10 minutes, otherwise 503 with `Retry-After`), and never with the read-only token (previews, `npm run dev`), which answers 503 instead. Can't refresh cached data. |
| Get one tour's details (calendar export) | `GET /api/tour-detail?url=<detail_url>` | Public, rate limited | Fetches and parses one tour's page on sac-uto.ch; only URLs of known tours. |
| Query tours from an AI assistant | `/api/mcp` (MCP over HTTP) | Public, rate limited | Search and details for AI assistants; tour lists come from the cache only, never from a scrape. See [MCP server](#mcp-server). |
| Check that the cache is fresh | `GET /api/health` | Public | Read-only: age of the cached current and next year; 503 after 48 hours. |
| See backfill progress and what the next run would do | `GET /api/cron/warm-cache?status=check` | `CRON_SECRET` | Read-only: reads Redis, doesn't scrape. |
| Refresh or repair the cache now (the nightly job) | `GET /api/cron/warm-cache` | `CRON_SECRET` | Always scrapes sac-uto.ch fresh for the years the job picks (backfill, or the current and next year) and writes them with the guarded `replaceCachedTours`. Each call is a real scrape: use it sparingly. With the read-only token (`npm run dev`), nothing is scraped: every year fails and the call returns 500. |

Endpoints that need `CRON_SECRET` take it as `Authorization: Bearer $CRON_SECRET`. Vercel's cron sends it automatically.

### Refreshing or repairing the cache by hand

Maintainers only, and only when you mean to change production data.

**In production:** call the nightly job yourself. Each call is a real scrape of sac-uto.ch.

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://uto-touren.vercel.app/api/cron/warm-cache
```

**From your machine** (for example to test the job or rate limiting against real Redis): `npm run dev` normally runs with the read-only token and can't write (see [Tour data for local development](../CONTRIBUTING.md#tour-data-for-local-development)). To write:

1. In `.env.local`, comment out `KV_REST_API_READ_ONLY_TOKEN` and add `KV_REST_API_TOKEN` with the read-write token from the Upstash database page. With no read-only token set, the dev server uses the read-write token.
2. Restart `npm run dev` and call the endpoint, e.g. `curl http://localhost:3000/api/cron/warm-cache`. Under `npm run dev` without `CRON_SECRET`, no header is needed.
3. Afterwards, delete `KV_REST_API_TOKEN`, restore the read-only token, and restart again.

Coding agents never do this unless asked.

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | No | Canonical URL for OG metadata (defaults to `https://uto-touren.vercel.app`) |
| `KV_REST_API_URL` | No | Upstash Redis REST endpoint — enables persistent cross-cold-start cache |
| `KV_REST_API_TOKEN` | No | Upstash Redis REST token |
| `KV_REST_API_READ_ONLY_TOKEN` | No | Read-only Upstash token. Used instead of `KV_REST_API_TOKEN` under `npm run dev` and in preview deployments, so local development and PR previews can't write to production Redis |
| `SCRAPE_DISABLED` | No | Set to `1` to turn off every request to sac-uto.ch (scraping and tour details), e.g. for local development without Redis |
| `CRON_SECRET` | No | Bearer token for cron endpoint authentication (required in production) |

In Vercel, the Upstash store is connected to Production and Preview only, through the Marketplace integration, which manages and rotates the variables. Development is left out on purpose: Vercel can't keep variables Secret there, and `vercel env pull` would bring the read-write token to a laptop. The dashboard only offers "All environments" or "Production only", so set or restore this with the CLI: `vercel storage connect upstash-kv-uto-touren --project uto-touren --environment production --environment preview`.

Without Upstash env vars the app falls back to an in-process cache that is lost on each cold start. Without `CRON_SECRET`, the cron endpoint is disabled in production.

## Monitoring

`GET /api/health` reports how old the cached current and next year are and answers 503 once either is older than 48 hours (two failed nightly refreshes). `.github/workflows/health.yml` polls it daily and fails when it isn't healthy. GitHub then notifies the user who added the workflow or last changed its schedule, by email if their notification settings (System → Actions) include it. Run it by hand under Actions → Cache health.

## MCP server

The app exposes a public, stateless MCP endpoint (Streamable HTTP) at `/api/mcp`, built with [mcp-handler](https://github.com/vercel/mcp-handler). No authentication is required. User-facing setup instructions are at [`/mcp`](https://uto-touren.vercel.app/mcp) (German) and [`/en/mcp`](https://uto-touren.vercel.app/en/mcp) (English).

```bash
# Claude Code
claude mcp add --transport http uto-touren https://uto-touren.vercel.app/api/mcp

# Local testing with the MCP Inspector
npm run dev
npx @modelcontextprotocol/inspector   # connect to http://localhost:3000/api/mcp
```

| Tool | Description |
|---|---|
| `search_tours` | Filter by date range or years, tour type, event type, group, status, exact difficulty or difficulty range (within one scale), duration, weekdays, and title/leader substring (case- and accent-insensitive). Upcoming tours only by default. Paged: default 25, max 100. |
| `get_tour_details` | Route, equipment, travel route, accommodation, costs and registration start for one tour, by its `detail_url`. Only URLs present in the cached tour data are fetched. |
| `get_reference_data` | Valid tour types, event types, groups, statuses, difficulty scales and the year range. |

Design notes:

- **Cache-only lists.** `search_tours` reads only from the memory/Redis cache (`getCachedToursOnly`) and never scrapes sac-uto.ch. Uncached years are reported in `unavailable_years`.
- **Details** use the same cached fetch as `/api/tour-detail`, so a cache miss makes one request to sac-uto.ch. Failed fetches are not cached, so a temporary SAC outage is retried.
- **`/api/tour-detail`** (used by the website's calendar export) has the same protections: URLs that the cached tour data shows are not real tours get a 404 (if a year's data isn't cached, e.g. without Redis, the request is allowed so the export keeps working), 30 requests/min per client (429 with `Retry-After`), and successful responses are cached on Vercel's CDN for an hour (`s-maxage=3600`). The server reuses a fetched detail page for a day, so edits on sac-uto.ch show up within about a day, like the tour lists.
- **Rate limiting** per client via `@upstash/ratelimit`: 60 requests/min overall, 10/min for `get_tour_details`. Clients are keyed by a truncated HMAC-SHA-256 of their IP (keyed with the Redis token), so raw IPs are never stored. Without Redis, limits are disabled.
