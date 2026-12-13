<p align="center">
  <img src="public/logo.svg" alt="UtoTouren" width="96" height="96">
</p>
<h1 align="center">UtoTouren</h1>

<p align="center">
  <a href="https://github.com/weiligao/uto-touren/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/weiligao/uto-touren/release.yml?branch=main&label=CI" alt="CI and release status of main"></a>
  <a href="https://github.com/weiligao/uto-touren/actions/workflows/health.yml"><img src="https://github.com/weiligao/uto-touren/actions/workflows/health.yml/badge.svg?branch=main" alt="Cache health"></a>
  <a href="https://github.com/weiligao/uto-touren/releases/latest"><img src="https://img.shields.io/github/v/release/weiligao/uto-touren?label=Release" alt="Latest release"></a>
</p>

A web app for searching, filtering and exporting tours from [SAC-Sektion Uto](https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/). Scrapes the official tour listing, parses results server-side, and displays them in a filterable table or month calendar view. Live at [uto-touren.vercel.app](https://uto-touren.vercel.app), in German and [English](https://uto-touren.vercel.app/en).

## Features

### Filtering & Browsing

- Faceted, chip-based filters for year, tour type, event type, group, status, weekday, duration, difficulty, tour leader name, tour title
- Multi-select support: search and select multiple filters to match any combination
- Collapsible filter panel with active-filter count badge
- Table view (expandable rows on mobile)
- Calendar view (multi-day spanning, swipe navigation on mobile)
- A landing page per tour type (e.g. `/tours/ski-tours`, in English `/en/tours/ski-tours`) listing its upcoming tours

### Languages & Accessibility

- German at the site root, English under `/en`. Visitors whose browser prefers the other language get a suggestion to switch
- Tour titles, names and difficulty grades stay as SAC publishes them; SAC's fixed vocabulary (tour types, groups, statuses) is translated
- Built to WCAG 2.2 AA: every page is checked with axe in the browser tests, on desktop and phone

### Tour Details & Export

- Status indicators: open, full/cancelled, not yet open
- Tooltips with tour details and links to the original listing
- Export to calendar: `.ics` download or direct Google Calendar links
- Calendar entries include route, equipment, accommodation, and cost info

### Sharing, Caching & Automation

- All filters and view state are persisted in the URL for easy sharing
- Results cached in Redis (7 days for the current and next year, permanently for past years) and in server memory (1 hour for the current and next year, 7 days for past years), for instant repeat filtering
- Automated backend job (cron) fetches and updates tours with resumable backfill strategy

### MCP Server for AI Assistants

- Public [MCP](https://modelcontextprotocol.io) endpoint so AI assistants can search the cached tour data
- See [MCP Server](#mcp-server) below

### Analytics & Monitoring

- Vercel Analytics and Speed Insights for performance monitoring
- A daily health check that fails when the cached tours stop being refreshed (see [Monitoring](#monitoring))

## Development

Requires Node.js 26 (see `.nvmrc`).

```bash
npm install
npm run dev          # http://localhost:3000
```

Everything else a developer needs (tour data for local development without scraping sac-uto.ch, all npm scripts, tests, code style, the PR process) is in [CONTRIBUTING.md](CONTRIBUTING.md).

Releases and the changelog are made by [release-please](https://github.com/googleapis/release-please) from Conventional Commit PR titles; production deploys when a release is created.

## Caching & Scraping Strategy

### Initial Backfill

On first deployment, the cron job scrapes historical tours from 2013 to current+1 year. This is chunked across multiple cron invocations to prevent timeout. Per-year completion is tracked in Redis, enabling resumable backfill.

**Track progress** via status endpoint:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://uto-touren.vercel.app/api/cron/warm-cache?status=check"
```

Response includes `pendingHistoricalYears` and `fullScrapeComplete` flag.

### Regular Updates

Once backfill completes (global flag set), cron switches to **regular-update mode**: scrapes the current and next calendar year on each invocation to capture newly-added or modified tours.

### Cache TTL

Cached tour data uses a year-dependent TTL in Redis:

- **Current and next year**: 7-day TTL. These years change frequently and are refreshed daily by cron; the TTL provides a fallback window if a scrape fails.
- **Historical years**: no TTL (cached permanently). Past tour data is immutable, so it never expires and is not lost if a scrape later returns incomplete results.

When the calendar year rolls over, the nightly job also scrapes the previous year while its entry still has a TTL (or has expired). That write stores it with no TTL, moving it to permanent storage, and later runs skip it.

`GET /api/scrape` responses are also cached on Vercel's CDN: 1 hour for the current and next year (`s-maxage=3600`), 7 days for past years. Errors are never cached.

### Cron Schedule

Configured in `vercel.json`. See that file for the exact schedule.

### Monitoring

`GET /api/health` reports how old the cached current and next year are and answers 503 once either is older than 48 hours (two failed nightly refreshes). `.github/workflows/health.yml` polls it daily and fails when it isn't healthy. GitHub then notifies the user who added the workflow or last changed its schedule, by email if their notification settings (System → Actions) include it. Run it by hand under Actions → Cache health.

### Where sac-uto.ch Is Contacted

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

## API Endpoints

| Use case | Endpoint | Access | What it does |
|---|---|---|---|
| Get one year's tours (what the website calls) | `GET /api/scrape?year=YYYY` | Public | Answers from the memory or Redis cache. Scrapes sac-uto.ch only when the year isn't cached (at most once per year per 10 minutes, otherwise 503 with `Retry-After`), and never with the read-only token (previews, `npm run dev`), which answers 503 instead. Can't refresh cached data. |
| Get one tour's details (calendar export) | `GET /api/tour-detail?url=<detail_url>` | Public, rate limited | Fetches and parses one tour's page on sac-uto.ch; only URLs of known tours. |
| Query tours from an AI assistant | `/api/mcp` (MCP over HTTP) | Public, rate limited | Search and details for AI assistants; tour lists come from the cache only, never from a scrape. See [MCP Server](#mcp-server). |
| Check that the cache is fresh | `GET /api/health` | Public | Read-only: age of the cached current and next year; 503 after 48 hours. |
| See backfill progress and what the next run would do | `GET /api/cron/warm-cache?status=check` | `CRON_SECRET` | Read-only: reads Redis, doesn't scrape. |
| Refresh or repair the cache now (the nightly job) | `GET /api/cron/warm-cache` | `CRON_SECRET` | Always scrapes sac-uto.ch fresh for the years the job picks (backfill, or the current and next year) and writes them with the guarded `replaceCachedTours`. Each call is a real scrape: use it sparingly. With the read-only token (`npm run dev`), nothing is scraped: every year fails and the call returns 500. |

Endpoints that need `CRON_SECRET` take it as `Authorization: Bearer $CRON_SECRET`. Vercel's cron sends it automatically.

### Refreshing or Repairing the Cache by Hand

Maintainers only, and only when you mean to change production data.

**In production:** call the nightly job yourself. Each call is a real scrape of sac-uto.ch.

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://uto-touren.vercel.app/api/cron/warm-cache
```

**From your machine** (for example to test the job or rate limiting against real Redis): `npm run dev` normally runs with the read-only token and can't write (see [Tour data for local development](CONTRIBUTING.md#tour-data-for-local-development)). To write:

1. In `.env.local`, comment out `KV_REST_API_READ_ONLY_TOKEN` and add `KV_REST_API_TOKEN` with the read-write token from the Upstash database page. With no read-only token set, the dev server uses the read-write token.
2. Restart `npm run dev` and call the endpoint, e.g. `curl http://localhost:3000/api/cron/warm-cache`. Under `npm run dev` without `CRON_SECRET`, no header is needed.
3. Afterwards, delete `KV_REST_API_TOKEN`, restore the read-only token, and restart again.

Coding agents never do this unless asked.

## MCP Server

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

## Environment Variables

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

## Tech Stack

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

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on reporting bugs, suggesting features, and submitting pull requests.
