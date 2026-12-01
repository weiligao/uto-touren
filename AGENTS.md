# AGENTS.md

Guidance for coding agents (Claude Code and others) working on UtoTouren: a Next.js app that scrapes the public tour listing of SAC-Sektion Uto (sac-uto.ch), caches it in Upstash Redis, and lets people filter tours, export them to calendars, and query them over MCP.

## Commands

| Task | Command |
|---|---|
| Dev server | `npm run dev` (http://localhost:3000) |
| Lint | `npm run lint` |
| Type check | `npm run typecheck` |
| Tests | `npm test` (one file: `npx vitest run path/to/file.test.ts`) |
| Production build | `npm run build` |
| Browser tests | `npm run test:e2e` (Playwright; first run `npx playwright install chromium`) |

Before saying a change is done, run lint, typecheck and tests; also run the build when you touched pages, routes, config or caching, and the browser tests when you touched UI or client-side data loading. Git hooks (lefthook) run lint and typecheck on commit and tests on push.

## Architecture

- `src/app/page.tsx`: home page (server, `force-dynamic`). Renders the upcoming tours of the current and next year from the cache. `HomeClient.tsx` (client) owns filter state, syncs it to the URL (`src/lib/url-list.ts`), and loads only the years the view needs from `/api/scrape` (`src/lib/tour-years.ts` decides which, `src/app/useTourData.ts` loads them; a failed year doesn't hide the others).
- `src/app/tours.ts`: the tour cache. Memory → Redis → scrape from SAC. `resolveTours` may scrape; `getCachedToursOnly` never does; `replaceCachedTours` is the guarded write used by the cron job.
- `src/app/api/scrape/`: `_scraper.ts` fetches result pages, `_parser.ts` parses them with cheerio, `route.ts` serves `GET /api/scrape?year=YYYY`.
- `src/app/api/cron/warm-cache/`: nightly job (schedule in `vercel.json`, auth via `CRON_SECRET`). Backfills 2013 → next year once, then refreshes the current and next year.
- `src/app/api/tour-detail/` and `src/lib/tour-detail.ts`: one tour's detail page (route, equipment, costs), rate limited and restricted to known tours.
- `src/app/api/mcp/` and `src/lib/mcp/tools.ts`: public MCP endpoint (`search_tours`, `get_tour_details`, `get_reference_data`). Cache-only for tour lists.
- `src/lib/`: pure logic and shared code: `constants.ts` (tour types, difficulty scales, rate limits), `tour-query.ts` (server-side filtering), `rate-limit.ts`, `utils.ts` (dates, `.ics` export), `types.ts`.
- `src/app/components/`: UI (table, calendar, filters, export menu). `/mcp`, `/privacy`, `/legal` are static German pages.

Past years are cached in Redis permanently; current and next year expire after 7 days and are refreshed nightly. A busy year has about 1,400 tours.

## Rules

- **Never send requests to sac-uto.ch from tests or builds.** Mock `fetch` in tests (see `src/app/api/scrape/_scraper.test.ts`). A build that scrapes is a bug; check build logs for `Scrape 20xx offset=` lines. Any new code path that can scrape must be protected (read the cache first, and rate limit or lock anything visitors can trigger).
- **Don't read, print or commit `.env*` files.** Locally, `npm run dev` uses the read-only Redis token when `KV_REST_API_READ_ONLY_TOKEN` is set, so the dev server can't write to production Redis. Don't set `REDIS_ALLOW_DEV_WRITES=1` unless the user asks.
- **Swallowed errors during rendering:** in a `catch` that doesn't rethrow, in code that can run while a page renders, call `unstable_rethrow(err)` first. Otherwise Next's internal errors are mistaken for failures.
- **Privacy:** when a change affects what data is collected, stored, logged or sent to a third party, update `src/app/privacy/page.tsx` in the same PR.
- **UI text** is Swiss Standard German (de-CH): write "ss", never "ß". Code, comments, commit messages and API/MCP descriptions are English.

## Code style

- TypeScript strict, no `any`, `import type` for type-only imports, braces on every `if`.
- Functional React components with named exports (Next's `page`/`layout`/route files are the exceptions); `"use client"` only where hooks or browser APIs are needed.
- Tailwind for styling. Accessibility target is WCAG 2.2 AA: keyboard support, visible focus, ARIA only where native semantics aren't enough, layouts that work at phone width.
- Unit tests live next to the code as `*.test.ts` (Vitest). Keep them deterministic: fake timers for dates and delays, mocks for Redis and `fetch`. When fixing a bug, add a test that fails without the fix.
- Browser tests live in `e2e/` (Playwright, desktop and phone). The app server runs without Redis and with `SCRAPE_DISABLED=1`; tour data comes from fixtures in `e2e/fixtures.ts`. Every page also gets an axe WCAG 2.2 AA scan and a no-horizontal-scroll check, so new pages belong in `e2e/accessibility.spec.ts`.

## Git and releases

- Conventional Commits (`fix:`, `feat:`, `chore:` …). PRs are squash-merged, so the **PR title** becomes the commit that release-please reads: give it the right type.
- Commits must be signed. Never force-push to shared branches; to update a PR branch with `main`, merge rather than rebase.
- Keep PRs to one logical change.
