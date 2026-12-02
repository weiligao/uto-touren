<p align="center">
  <img src="public/logo.svg" alt="UtoTouren" width="96" height="96">
</p>
<h1 align="center">UtoTouren</h1>

A web app for searching, filtering and exporting tours from [SAC-Sektion Uto](https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/). Scrapes the official tour listing, parses results server-side, and displays them in a filterable table or month calendar view.


## Features

### Filtering & Browsing
- Faceted, chip-based filters for year, tour type, event type, group, status, weekday, duration, difficulty, tour leader name, tour title
- Multi-select support: search and select multiple filters to match any combination
- Collapsible filter panel with active-filter count badge
- Table view (expandable rows on mobile)
- Calendar view (multi-day spanning, swipe navigation on mobile)

### Tour Details & Export
- Status indicators: open, full/cancelled, not yet open
- Tooltips with tour details and links to the original listing
- Export to calendar: `.ics` download or direct Google Calendar links
- Calendar entries include route, equipment, accommodation, and cost info

### Sharing, Caching & Automation
- All filters and view state are persisted in the URL for easy sharing
- Results cached in Redis for 7 days and in server memory (1 hour for the current and next year, 7 days for past years), for instant repeat filtering
- Automated backend job (cron) fetches and updates tours with resumable backfill strategy

### MCP Server for AI Assistants
- Public [MCP](https://modelcontextprotocol.io) endpoint so assistants like Claude can search the cached tour data
- See [MCP Server](#mcp-server) below

### Analytics & Monitoring
- Vercel Analytics and Speed Insights for performance monitoring

## Development

Requires Node.js 26 (see `.nvmrc`).

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Type-check with TypeScript |
| `npm run lint:architecture` | Check layering rules (dependency-cruiser) |
| `npm run lint:unused` | Find unused files, exports and dependencies (knip) |
| `npm run test:e2e` | Browser tests (Playwright) |
| `npm test` | Run Vitest tests |
| `node scripts/generate-icons.mjs` | Regenerate app icons (apple-icon, 512 px) |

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
`GET /api/health` reports how old the cached current and next year are and answers 503 once either is older than 48 hours (two failed nightly refreshes). `.github/workflows/health.yml` polls it daily and fails when it isn't healthy. GitHub then notifies the user who added the workflow or last changed its schedule, by email if their notification settings (System → Actions) include it. Run it by hand under Actions → Cache health; to test the notification, set its `url` input to an address that doesn't answer 200.

## MCP Server

The app exposes a public, stateless MCP endpoint (Streamable HTTP) at `/api/mcp`, built with [mcp-handler](https://github.com/vercel/mcp-handler). No authentication is required. User-facing setup instructions (German) are at [`/mcp`](https://uto-touren.vercel.app/mcp).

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
- **`/api/tour-detail`** (used by the website's calendar export) has the same protections: URLs that the cached tour data shows are not real tours get a 404 (if a year's data isn't cached, e.g. without Redis, the request is allowed so the export keeps working), 30 requests/min per client (429 with `Retry-After`), and successful responses are cached on Vercel's CDN (`s-maxage=86400`).
- **Rate limiting** per client via `@upstash/ratelimit`: 60 requests/min overall, 10/min for `get_tour_details`. Clients are keyed by a truncated HMAC-SHA-256 of their IP (keyed with the Redis token), so raw IPs are never stored. Without Redis, limits are disabled.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | No | Canonical URL for OG metadata (defaults to `https://uto-touren.vercel.app`) |
| `KV_REST_API_URL` | No | Upstash Redis REST endpoint — enables persistent cross-cold-start cache |
| `KV_REST_API_TOKEN` | No | Upstash Redis REST token |
| `KV_REST_API_READ_ONLY_TOKEN` | No | Read-only Upstash token. Used instead of `KV_REST_API_TOKEN` under `npm run dev`, so local development can't write to production Redis |
| `REDIS_ALLOW_DEV_WRITES` | No | Set to `1` to use the read-write token under `npm run dev` |
| `CRON_SECRET` | No | Bearer token for cron endpoint authentication (required in production) |

Without Upstash env vars the app falls back to an in-process cache that is lost on each cold start. Without `CRON_SECRET`, the cron endpoint is disabled in production.

## Tech Stack

- [Next.js](https://nextjs.org) 16 (App Router)
- [React](https://react.dev) 19
- [Tailwind CSS](https://tailwindcss.com) v4
- [cheerio](https://cheerio.js.org) for HTML parsing
- [Upstash Redis](https://upstash.com) for persistent serverless cache and rate limiting
- [mcp-handler](https://github.com/vercel/mcp-handler) and the [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) for the MCP endpoint
- [Vitest](https://vitest.dev) for unit tests
- [Vercel Analytics](https://vercel.com/docs/analytics) for usage analytics
- [Vercel Speed Insights](https://vercel.com/docs/speed-insights) for performance monitoring

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on reporting bugs, suggesting features, and submitting pull requests.
