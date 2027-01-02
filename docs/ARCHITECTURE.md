# Architecture

How UtoTouren works today. What comes next is in [ROADMAP.md](ROADMAP.md), the rules for changing code in [AGENTS.md](../AGENTS.md), setup and scripts in [CONTRIBUTING.md](../CONTRIBUTING.md).

## Principles

- **sac-uto.ch is contacted as little as possible.** Tour lists come from the cache; only the nightly job and a visitor's request for an uncached year (behind a lock) scrape. Tests and builds never send requests to it.
- **Past tours don't change, so they are cached for good;** the current and next year are refreshed nightly.
- **Only production is public.** Previews and the dev server use a read-only Redis token, so they can't write to production data.
- **Simple:** the simplest solution that does the job and is easy to maintain. More complexity needs a benefit that is worth its cost.

## Stack

| Part | Choice |
|---|---|
| App | [Next.js](https://nextjs.org) 16 (App Router), [React](https://react.dev) 19, [TypeScript](https://www.typescriptlang.org) strict, [Tailwind CSS](https://tailwindcss.com) v4, Vercel Hobby (non-commercial) |
| Calendar | [FullCalendar](https://fullcalendar.io) for the month view |
| Scraping | [parse5](https://parse5.js.org) and [css-select](https://github.com/fb55/css-select) for HTML parsing |
| Storage | [Upstash Redis](https://upstash.com) for the tour cache, accounts and rate limits |
| MCP endpoint | [mcp-handler](https://github.com/vercel/mcp-handler), the [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk) and [zod](https://zod.dev) |
| Monitoring | [Vercel Analytics](https://vercel.com/docs/analytics) and [Speed Insights](https://vercel.com/docs/speed-insights) for usage and performance |
| Quality | [Vitest](https://vitest.dev) with [Testing Library](https://testing-library.com), [Playwright](https://playwright.dev) with [axe](https://github.com/dequelabs/axe-core), [ESLint](https://eslint.org), [Prettier](https://prettier.io), [knip](https://knip.dev) (unused code), [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) (layering rules), [lefthook](https://lefthook.dev) (git hooks), [release-please](https://github.com/googleapis/release-please) (releases) |

## Code layers

Enforced by dependency-cruiser (`.dependency-cruiser.cjs`):

- **`src/lib/`:** pure logic that runs anywhere, server or browser. May only import `src/lib/`. `constants.ts` (tour types, difficulty scales, rate limits), `types.ts`, `dates.ts` (German dates, YYYY-MM-DD, today in Zurich), `ics.ts` (`.ics` files and Google Calendar links), `utils.ts` (small tour-field helpers), `tour-query.ts` (filtering), `tour-years.ts` (which years a view needs), `url-list.ts` (filter lists in URLs), `i18n/` (UI text: `de.ts` is the dictionary, `getMessages(locale)`; client components use `useMessages()` from `src/app/components/LocaleProvider.tsx`, server components take a `locale` prop).
- **`src/server/`:** server-only code. Every file starts with `import "server-only";` (add it to new files), so the build fails if browser code imports it. Never imports `src/app/`.
  - `tours.ts`: the tour cache. Memory → Redis → scrape from SAC. `resolveTours` may scrape (behind a per-year lock); `getCachedToursOnly` never does; `replaceCachedTours` is the guarded write used by the cron job.
  - `scrape/scraper.ts` fetches SAC result pages, `scrape/parser.ts` parses them (`src/server/html.ts`: parse5; elements are found with css-select). `SCRAPE_DISABLED=1` turns off every request to sac-uto.ch (scraping and tour detail pages); the read-only Redis token (dev server, previews) turns off scraping, because the result couldn't be stored.
  - `tour-detail.ts` (one tour's detail page, restricted to known tours), `rate-limit.ts`, `redis.ts`, `sac-fetch.ts` (timeouts, headers), `mcp/tools.ts` (MCP tools).
  - `auth/`: accounts without names or emails, in Redis. `users.ts` (accounts, passkeys, Google link, 2-year expiry after last use), `session.ts` (opaque token in the `__Host-session` cookie, only its hash stored), `passkeys.ts` (WebAuthn via `@simplewebauthn/server`), `google.ts` (OpenID Connect via `arctic`, `openid` scope only), `origin.ts` and `http.ts` (same-origin check and rate limit for every request that changes an account). `favorites.ts` (next to `auth/`): an account's favorite tours, a Redis set of SAC tour numbers.
- **`src/app/`:** routes, pages and components. Browser code (`components/`, `HomeClient.tsx`, and hooks named `use*.ts` such as `useTourData.ts` and `useUrlFilterState.ts`) must not import `src/server/`; it fetches from API routes.
  - **Two languages, one root layout each:** German pages in `(de)/` at the site root (`/`, `/tours/[slug]`, `/privacy`, `/legal`, `/mcp`, `/login`, `/account`), English pages in `(en)/en/` (`/en`, `/en/tours/[slug]`, `/en/mcp`, `/en/login`, `/en/account`). The MCP page's prose is written per language in its two page files (shared parts in `views/McpParts.tsx`); keep both in step. Both layouts render `components/RootDocument.tsx`. Page bodies are shared views in `views/` that take a `locale` (`HomeView`, `TourTypeView`, `NotFoundView`, `LoginView`, `AccountView`), so a route file is a one-line wrapper. `/de/…` permanently redirects to `/…` (`next.config.ts`). Unmatched URLs get `global-not-found.tsx`; unknown `/en/…` URLs get the English 404 via `(en)/en/[...rest]`.
  - `views/HomeView.tsx`: home page (server, `force-dynamic`). Renders the upcoming tours of the current and next year. `HomeClient.tsx` owns filter state, syncs it to the URL, and loads only the years the view needs from `/api/scrape` via `useTourData.ts` (a failed year doesn't hide the others).
  - `api/scrape/` (`GET /api/scrape?year=YYYY`), `api/tour-detail/`, `api/mcp/` (public MCP endpoint, cache-only for tour lists), `api/cron/warm-cache/` (nightly job, schedule in `vercel.json`, auth via `CRON_SECRET`; backfills 2013 → next year once, then refreshes the current and next year, plus the previous year until it is stored without expiry). `api/health/` (age of the cached current and next year; 503 after 48 hours, polled daily by `.github/workflows/health.yml`). `api/auth/` (passkey and Google sign-in, sign-out) and `api/account/` (read and delete the account or one sign-in method). `api/favorites/` (the signed-in account's favorites; the browser's `useFavorites.ts` loads them once `useAccount.ts` reports a session).
  - `components/`: UI (table, calendar, filters, export menu). `/privacy` and `/legal` are static pages in German only, with an English note; `/mcp` is static and exists in both languages (`/en/mcp`).

## Design

The rules are in [AGENTS.md](../AGENTS.md), "Design". The shared parts, in `src/app/components/` unless another folder is named:

- **Colors:** `src/app/globals.css`, each for light and dark. ESLint refuses Tailwind's own colors.
- **Buttons and boxes:** `styles.ts`: `primaryButton`, `secondaryButton`, `dangerButton` for what takes something away, `finalDangerButton` for the last click before it, `errorBox`, `noteBox`.
- **Pages:** `BrandHeader` and `Footer` around each, `src/app/views/ErrorView.tsx` and `NotFoundView.tsx` for errors.
- **Filters:** `filters/FilterRow.tsx`, and `filters/SearchableFilterRow.tsx` for a list that grows; the chips' looks are in `filters/chips.ts`. Each has a dot that resets it, which keeps its place while it is hidden.
- **Signs beside a tour:** `StatusMark` shows a status by shape and words, `TourTooltip` a tour's details in the calendar.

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

On first deployment, the cron job scrapes the tours from 2013 to next year, a few years per run to stay within the timeout. Redis records which years are done, so each run resumes there. Progress (`pendingHistoricalYears`, `fullScrapeComplete`):

```bash
curl -H "Authorization: Bearer $CRON_SECRET" \
  "https://uto-touren.vercel.app/api/cron/warm-cache?status=check"
```

### Regular updates

Once the backfill is complete, each run scrapes the current and next year.

### Cron schedule

In `vercel.json`.

### Health check

`GET /api/health` reports how old the cached current and next year are and answers 503 once either is older than 48 hours (two failed nightly refreshes) or missing. Only in the first 48 hours of January may the next year be missing: the last refresh in December didn't cover it yet. `.github/workflows/health.yml` polls it daily and fails when it isn't healthy; GitHub then notifies the user who added the workflow or last changed its schedule. Run it by hand under Actions → Data: health check.

## Data storage

A busy year has about 1,400 tours. Cached tour data uses a year-dependent TTL in Redis:

- **Current and next year:** 7 days, refreshed nightly; the rest is reserve for failed scrapes.
- **Past years:** no TTL. They don't change, and an incomplete scrape later can't lose them.

When the calendar year rolls over, the nightly job also scrapes the previous year while its entry still has a TTL (or has expired). That write stores it with no TTL, moving it to permanent storage, and later runs skip it.

Every key starts with `uto-touren:` (left out below; `src/server/keys.ts`, `src/server/auth/keys.ts`). Gipfelfenster keeps its accounts in the same database under `gipfelfenster:`, because Upstash's free plan has only one: both sites share its limits and its write token.

Until January 2027 the keys had no prefix. The nightly job moves the tour cache in its first run (`src/server/old-keys.ts`), and an account is moved when it is next used (`src/server/auth/old-keys.ts`). Never go back to a release from before that: it would find no cache and scrape every year again.

Accounts live in the same database (`src/server/auth/`). An account has no name or email: a random ID (`user:<id>`), its passkeys (`user:<id>:passkeys`, with an index `passkey:<credential ID>`), optionally an HMAC of a Google account ID (`google:<hash>`), its sessions (`session:<SHA-256 of the token>`, listed in `user:<id>:sessions`), and its favorites (`user:<id>:favorites`, a set of SAC tour numbers, `src/server/favorites.ts`). Every account key expires 2 years after the account was last used, and each day of use pushes that back, so abandoned accounts disappear without a cleanup job. Sessions expire 180 days after their last use. WebAuthn challenges (`webauthn:challenge:<id>`) live 5 minutes and are read once.

`GET /api/scrape` responses are also cached on Vercel's CDN: 1 hour for the current and next year (`s-maxage=3600`), 7 days for past years. Errors are never cached.

## Sources

| Data | Source | Contacted by, when | Access |
|---|---|---|---|
| Tours | [sac-uto.ch](https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/), the public tour listing of SAC-Sektion Uto | The nightly job; a visitor's request for a year that isn't cached | Public pages, no key |
| Tour details | Each tour's page on sac-uto.ch | A calendar export or an AI assistant's request, unless cached | Public pages, no key |

### Where sac-uto.ch is contacted

Two switches decide it. **Read-only mode** is automatic: with `KV_REST_API_READ_ONLY_TOKEN` set, previews and `npm run dev` use that token, and `scrapeTours` refuses to scrape because the result couldn't be stored. **`SCRAPE_DISABLED=1`** is set by hand and stops every request to sac-uto.ch, including tour detail pages; it is also the emergency stop for production.

| Environment | Redis | Read-only mode | `SCRAPE_DISABLED` | Tour lists scraped | Tour detail pages fetched |
|---|---|---|---|---|---|
| Production | Read-write token | No | Not set | Nightly cron job; a visitor's request for an uncached year (behind a lock) | Yes |
| Preview | Read-only token | Yes | Not set | No | Yes |
| `npm run dev:sample` | A local fake with made-up tours | No | `1` | No | No |
| `npm run dev` with the read-only token | Read-only token | Yes | Not set | No | Yes |
| `npm run dev` with `SCRAPE_DISABLED=1` | None | No | `1` | No | No |
| `npm run dev` with nothing set (avoid) | None | No | Not set | Yes, on every restart | Yes |
| Browser tests (`npm run test:e2e`) | None, or a local fake | No | `1` | No | No |
| Unit tests, builds | Mocked or none | No | Not set | No (`fetch` is mocked; no page renders tours at build time) | No |

Tour detail pages are fetched only for tours already in the cache, and each is cached (`tour-detail.ts`), the same in every environment.

## API endpoints

| Endpoint | Access | What it does |
|---|---|---|
| `GET /api/scrape?year=YYYY` | Public | Get one year's tours (what the website calls). Answers from the memory or Redis cache. Scrapes sac-uto.ch only when the year isn't cached (at most once per year per 10 minutes, otherwise 503 with `Retry-After`), and never with the read-only token (previews, `npm run dev`), which answers 503 instead. Can't refresh cached data. |
| `GET /api/tour-detail?url=<detail_url>` | Public, rate limited | Get one tour's details (calendar export). Fetches and parses one tour's page on sac-uto.ch; only URLs of known tours. |
| `/api/mcp` (MCP over HTTP) | Public, rate limited | Search and details for AI assistants; tour lists come from the cache only, never from a scrape. See [MCP endpoint](#mcp-endpoint). |
| `GET /api/health` | Public | Check that the cache is fresh. Read-only: age of the cached current and next year; 503 after 48 hours. |
| `GET /api/cron/warm-cache?status=check` | `CRON_SECRET` | See backfill progress and what the next run would do. Read-only: reads Redis, doesn't scrape. |
| `GET /api/cron/warm-cache` | `CRON_SECRET` | Refresh or repair the cache now (the nightly job). Always scrapes sac-uto.ch fresh for the years the job picks (backfill, or the current and next year) and writes them with the guarded `replaceCachedTours`. Each call is a real scrape: use it sparingly. With the read-only token (`npm run dev`), nothing is scraped: every year fails and the call returns 500. |
| `POST /api/auth/passkey/login/options`, then `…/login/verify` | Public, same origin, rate limited | Sign in with a passkey. Discoverable passkeys: the browser offers the site's passkeys, no username. The challenge's ID travels in a 5-minute cookie. User verification (PIN, fingerprint, face) is preferred, not required: an account holds only favorites (`REQUIRE_USER_VERIFICATION` in `src/server/auth/passkeys.ts`). |
| `POST /api/auth/passkey/register/options`, then `…/register/verify` | Public, same origin, rate limited | Create an account, or add a passkey to it. Signed out, creates the account and signs it in; signed in, adds the passkey to that account. |
| `GET /api/auth/google?next=/path`, then Google calls `GET /api/auth/google/callback` | Public, rate limited | Sign in with Google, or link it. OpenID Connect with PKCE and only the `openid` scope; only an HMAC of Google's account ID is stored. Failures end at `/login?error=…`. |
| `POST /api/auth/logout` | Same origin, rate limited | Sign out on this browser. Deletes the session. |
| `GET /api/account` | Public, rate limited with a session cookie | Read the account. `{ signedIn: false }`, or the account's passkeys and whether Google is linked. Called on every page; without a session cookie it doesn't touch Redis and isn't counted. |
| `DELETE /api/account`, `DELETE /api/account/passkeys/:id`, `DELETE /api/account/google` | Signed in, same origin, rate limited | Delete the account, or one sign-in method. Deleting the account removes every key and signs out everywhere. The last sign-in method can't be removed (409). |
| `GET /api/favorites` | Signed in, rate limited | Read the account's favorites. SAC tour numbers. Loaded by the home page once it knows the browser is signed in. |
| `PUT /api/favorites/:tourNumber`, `DELETE /api/favorites/:tourNumber` | Signed in, same origin, rate limited | Add or remove a favorite. At most 1,000 favorites per account (409 beyond). |

"Same origin" means the request's `Origin` header must be the site's own; with the SameSite=Lax session cookie, this stops other sites from changing an account.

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

### MCP endpoint

A public, stateless [MCP](https://modelcontextprotocol.io) server (Streamable HTTP) at `/api/mcp`, built with [mcp-handler](https://github.com/vercel/mcp-handler), without sign-in. [`/mcp`](https://uto-touren.vercel.app/mcp) and [`/en/mcp`](https://uto-touren.vercel.app/en/mcp) explain to visitors how to connect an assistant.

```bash
# Claude Code
claude mcp add --transport http uto-touren https://uto-touren.vercel.app/api/mcp

# Local testing with the MCP Inspector
npm run dev
npx @modelcontextprotocol/inspector   # connect to http://localhost:3000/api/mcp
```

| Tool | What it answers |
|---|---|
| `search_tours` | Filter by date range or years, tour type, event type, group, status, exact difficulty or difficulty range (within one scale), duration, weekdays, and title/leader substring (case- and accent-insensitive). Upcoming tours only by default. Paged: default 25, max 100. |
| `get_tour_details` | Route, equipment, travel route, accommodation, costs and registration start for one tour, by its `detail_url`. Only URLs present in the cached tour data are fetched. |
| `get_reference_data` | Valid tour types, event types, groups, statuses, difficulty scales and the year range. |

- **Cache-only lists:** `search_tours` reads only from the memory/Redis cache (`getCachedToursOnly`) and never scrapes sac-uto.ch. Uncached years are reported in `unavailable_years`.
- **Details:** they use the same cached fetch as `/api/tour-detail`, so a cache miss makes one request to sac-uto.ch. Failed fetches are not cached, so a temporary SAC outage is retried.
- **`/api/tour-detail`:** the website's calendar export uses it. It has the same protections: URLs that the cached tour data shows are not real tours get a 404 (if a year's data isn't cached, e.g. without Redis, the request is allowed so the export keeps working; but when Redis fails, so that the rate limit can't count it either, it gets a 503 and the export goes ahead without the details), 30 requests/min per client (429 with `Retry-After`), and successful responses are cached on Vercel's CDN for an hour (`s-maxage=3600`). The server reuses a fetched detail page for a day, so edits on sac-uto.ch show up within about a day, like the tour lists.
- **Rate limiting:** per client, with `@upstash/ratelimit`: 60 requests/min overall, 10/min for `get_tour_details`. Clients are keyed by a truncated HMAC-SHA-256 of their IP (keyed with the Redis token), so raw IPs are never stored. Without Redis, limits are disabled.

## Environment variables

Values live in Vercel and GitHub, never in the repo. The app starts without any; for local development see [Tour data for local development](../CONTRIBUTING.md#tour-data-for-local-development).

| Variable | Where | Description |
|---|---|---|
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Vercel: set by the Upstash integration, for production; for previews only the address, by hand | Redis: REST address and read-write token, for the cache that outlasts a cold start, accounts and rate limits |
| `KV_REST_API_READ_ONLY_TOKEN` | Vercel for previews and `.env.local`: by hand. The Upstash integration also sets it for production, which doesn't use it | Used instead of `KV_REST_API_TOKEN` under `npm run dev` and in preview deployments, so local development and PR previews can't write to production Redis |
| `CRON_SECRET` | Vercel | Bearer token for the cron endpoint, which is disabled in production without it |
| `AUTH_SECRET` | Vercel | For sign-in: key for the HMAC of Google account IDs. Generate it with `openssl rand -base64 32`. Changing it disconnects every linked Google account |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Vercel | For sign-in with Google: OAuth client (type "Web application") from the Google Cloud Console, with the redirect URI `https://uto-touren.vercel.app/api/auth/google/callback` and only the `openid` scope |
| `SCRAPE_DISABLED` | Optional | `1` turns off every request to sac-uto.ch (scraping and tour details), e.g. for local development without Redis |
| `NEXT_PUBLIC_APP_URL` | Optional | Canonical URL for OG metadata (defaults to `https://uto-touren.vercel.app`) |
| `VERCEL_TOKEN` (secret), `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` (variables) | GitHub: the token in the environments `Production` and `Preview` | Deployments from GitHub Actions. `VERCEL_ORG_ID` is the team ID (`team_…`); with the user ID, Vercel answers "Project not found" |
| `RELEASE_APP_PRIVATE_KEY` (secret), `RELEASE_APP_ID` (variable) | GitHub: the key in the environment `Release` | The GitHub App for release-please, so the release PR's checks run without approval |

In Vercel, the Upstash store `upstash-kv` is connected to Production only, through the Marketplace integration, which manages and rotates the variables. Previews have only the address and the read-only token, set by hand, so code in a pull request never sees the read-write token. When the read-only token is rotated, replace it there too: with a wrong one, previews load no tours; without one, they would scrape sac-uto.ch. Development is left out on purpose: `vercel env pull` would bring the read-write token to a laptop. The integration also adds `KV_URL` and `REDIS_URL` for Production; the app doesn't use them.

Without Upstash env vars the app falls back to an in-process cache that is lost on each cold start, and signing in fails. Under the read-only token (`npm run dev`, previews) signing in fails too, because sessions can't be stored; the browser tests cover sign-in against a writable fake Redis instead. Passkeys are bound to the host they were created on (`uto-touren.vercel.app`): a passkey made on a preview deployment doesn't work in production, and moving to a custom domain would need new passkeys.

## Deployment

GitHub Actions deploys with the Vercel CLI, not Vercel's Git integration: a PR gets a preview once the owner approves it (`ci.yml`, `deploy-preview`), and production is deployed when release-please creates a release and the checks on `main` pass (`release.yml`).

- **Approval:** the GitHub environments `Production` and `Preview` require the owner's approval, so a release waits until they approve its deployment in the workflow run. Previews need it because all projects in the Vercel team share the Hobby plan's limit of 100 deployments a day. A preview that waits for approval doesn't block merging.
- **Secrets:** `Production` and `Release`, which needs no approval, only accept the branch `main`. A secret that deploys or reaches production is stored in one of them, never for the whole repository: a workflow changed on any branch could read it there.
- **Access:** only production (`uto-touren.vercel.app`) is public. Every other deployment sits behind Vercel Authentication, so only the owner can open it.
