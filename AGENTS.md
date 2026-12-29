# AGENTS.md

Guidance for coding agents (Claude Code and others) working on UtoTouren: a Next.js app that scrapes the public tour listing of SAC-Sektion Uto (sac-uto.ch), caches it in Upstash Redis, and lets people filter tours, export them to calendars, and query them over MCP.

## Commands

| Task | Command |
|---|---|
| Every check below but the build and browser tests | `npm run check` (doesn't stop at a failure; lists the ones that failed) |
| Dev server | `npm run dev` (<http://localhost:3000>) |
| Lint | `npm run lint` |
| Format | `npm run format` (Prettier; CI runs `npm run format:check`) |
| Architecture rules | `npm run lint:architecture` |
| Unused code | `npm run lint:unused` (knip: unused files, exports, dependencies) |
| Markdown | `npm run lint:md` (markdownlint; `-- --fix` fixes what it can) |
| File paths in docs | `npm run lint:paths` (every path named in inline code must exist) |
| Wording | `npm run lint:wording` (American English spellings; "du" and "ss" in German UI text) |
| Mermaid diagrams | `npm run lint:mermaid` (every diagram in the docs must parse) |
| Type check | `npm run typecheck` |
| Tests | `npm test` (one file: `npx vitest run path/to/file.test.ts`) |
| Tests with coverage | `npm run test:coverage` (fails below the floors for `src/lib` and `src/server` in `vitest.config.ts`; CI runs this) |
| Production build | `npm run build` |
| Browser tests | `npm run test:e2e` (Playwright; first run, except in Claude Code's cloud sessions: `npx playwright install chromium`) |

Before saying a change is done, run `npm run check`; also run the build when you touched pages, routes, config or caching, and the browser tests when you touched UI or client-side data loading. Git hooks (lefthook) run lint, typecheck and the architecture rules on commit, and tests on push.

## Architecture

Three layers, enforced by `npm run lint:architecture` (dependency-cruiser, `.dependency-cruiser.cjs`):

- **`src/lib/`**: pure logic that runs anywhere, server or browser. May only import `src/lib/`. `constants.ts` (tour types, difficulty scales, rate limits), `types.ts`, `dates.ts` (German dates, YYYY-MM-DD, today in Zurich), `ics.ts` (`.ics` files and Google Calendar links), `utils.ts` (small tour-field helpers), `tour-query.ts` (filtering), `tour-years.ts` (which years a view needs), `url-list.ts` (filter lists in URLs), `i18n/` (UI text: `de.ts` is the dictionary, `getMessages(locale)`; client components use `useMessages()` from `src/app/components/LocaleProvider.tsx`, server components take a `locale` prop).
- **`src/server/`**: server-only code. Every file starts with `import "server-only";` (add it to new files), so the build fails if browser code imports it. Never imports `src/app/`.
  - `tours.ts`: the tour cache. Memory → Redis → scrape from SAC. `resolveTours` may scrape (behind a per-year lock); `getCachedToursOnly` never does; `replaceCachedTours` is the guarded write used by the cron job.
  - `scrape/scraper.ts` fetches SAC result pages, `scrape/parser.ts` parses them (`src/server/html.ts`: parse5; elements are found with css-select). `SCRAPE_DISABLED=1` turns off every request to sac-uto.ch (scraping and tour detail pages); the read-only Redis token (dev server, previews) turns off scraping, because the result couldn't be stored.
  - `tour-detail.ts` (one tour's detail page, restricted to known tours), `rate-limit.ts`, `redis.ts`, `sac-fetch.ts` (timeouts, headers), `mcp/tools.ts` (MCP tools).
  - `auth/`: accounts without names or emails, in Redis. `users.ts` (accounts, passkeys, Google link, 2-year expiry after last use), `session.ts` (opaque token in the `__Host-session` cookie, only its hash stored), `passkeys.ts` (WebAuthn via `@simplewebauthn/server`), `google.ts` (OpenID Connect via `arctic`, `openid` scope only), `origin.ts` and `http.ts` (same-origin check and rate limit for every request that changes an account). `favorites.ts` (next to `auth/`): an account's favorite tours, a Redis set of SAC tour numbers.
- **`src/app/`**: routes, pages and components. Browser code (`components/`, `HomeClient.tsx`, and hooks named `use*.ts` such as `useTourData.ts` and `useUrlFilterState.ts`) must not import `src/server/`; it fetches from API routes.
  - **Two languages, one root layout each:** German pages in `(de)/` at the site root (`/`, `/tours/[slug]`, `/privacy`, `/legal`, `/mcp`, `/login`, `/account`), English pages in `(en)/en/` (`/en`, `/en/tours/[slug]`, `/en/mcp`, `/en/login`, `/en/account`). The MCP page's prose is written per language in its two page files (shared parts in `views/McpParts.tsx`); keep both in step. Both layouts render `components/RootDocument.tsx`. Page bodies are shared views in `views/` that take a `locale` (`HomeView`, `TourTypeView`, `NotFoundView`, `LoginView`, `AccountView`), so a route file is a one-line wrapper. `/de/…` permanently redirects to `/…` (`next.config.ts`). Unmatched URLs get `global-not-found.tsx`; unknown `/en/…` URLs get the English 404 via `(en)/en/[...rest]`.
  - `views/HomeView.tsx`: home page (server, `force-dynamic`). Renders the upcoming tours of the current and next year. `HomeClient.tsx` owns filter state, syncs it to the URL, and loads only the years the view needs from `/api/scrape` via `useTourData.ts` (a failed year doesn't hide the others).
  - `api/scrape/` (`GET /api/scrape?year=YYYY`), `api/tour-detail/`, `api/mcp/` (public MCP endpoint, cache-only for tour lists), `api/cron/warm-cache/` (nightly job, schedule in `vercel.json`, auth via `CRON_SECRET`; backfills 2013 → next year once, then refreshes the current and next year, plus the previous year until it is stored without expiry). `api/health/` (age of the cached current and next year; 503 after 48 hours, polled daily by `.github/workflows/health.yml`). `api/auth/` (passkey and Google sign-in, sign-out) and `api/account/` (read and delete the account or one sign-in method). `api/favorites/` (the signed-in account's favorites; the browser's `useFavorites.ts` loads them once `useAccount.ts` reports a session).
  - `components/`: UI (table, calendar, filters, export menu). `/privacy` and `/legal` are static pages in German only, with an English note; `/mcp` is static and exists in both languages (`/en/mcp`).

Past years are cached in Redis permanently; current and next year expire after 7 days and are refreshed nightly. After New Year, the nightly job scrapes the previous year once more so it is stored permanently instead of expiring. A busy year has about 1,400 tours.

## Deployment, and what it rules out

The app runs on Vercel (Hobby plan, non-commercial), deployed from GitHub Actions with the Vercel CLI, not Vercel's Git integration: a PR gets a preview deployment once the owner approves it (`ci.yml`, `deploy-preview`), and production is deployed when release-please creates a release and the checks on `main` pass (`release.yml`). `VERCEL_TOKEN` is a repository secret; `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` are repository variables (`vars.*` in the workflows), the same for every environment. `VERCEL_ORG_ID` is the Vercel team ID (`team_…`), not the user ID: with the user ID, Vercel answers "Project not found". The GitHub environment `Production` requires the owner's approval, so a release waits until they approve its deployment in the workflow run; `Preview` requires it too, because all projects in the Vercel team share the Hobby plan's limit of 100 deployments a day. A preview that waits for approval doesn't block merging. Only production (`uto-touren.vercel.app`) is public. Every other deployment, including each PR preview, sits behind Vercel Authentication, so only the owner can open it. The read-only Redis token is used only in previews and under `npm run dev`, so whatever happens under it affects the owner, not visitors.

Keep code simple: handle what can happen in production. Don't add code or tests for cases that this setup rules out, such as visitors abusing a preview or the missing rate limits under the read-only token. If such an assumption matters to the code, note it in one comment. Before adding a guard, fallback or retry, name the production scenario it covers; if there is none, leave it out.

## Rules

- **Never send requests to sac-uto.ch from tests or builds.** Mock `fetch` in tests (see `src/server/scrape/scraper.test.ts`). A build that scrapes is a bug; check build logs for `Scrape 20xx offset=` lines. Any new code path that can scrape must be protected (read the cache first, and rate limit or lock anything public visitors can trigger in production). Previews (behind Vercel Authentication) and `npm run dev` only need what read-only mode gives them: no tour list scraping. Rate limits fail open there by design, and tour detail pages are still fetched.
- **Don't read, print or commit `.env*` files.** Locally, `npm run dev` uses the read-only Redis token when `KV_REST_API_READ_ONLY_TOKEN` is set, so the dev server, like PR previews, can't write to production Redis. Never ask for or use the read-write token locally, and never call `/api/cron/warm-cache` (a real scrape), unless the user asks. Which endpoint does what: docs/ARCHITECTURE.md, "API endpoints".
- **Swallowed errors during rendering:** in a `catch` that doesn't rethrow, in code that can run while a page renders, call `unstable_rethrow(err)` first. Otherwise Next's internal errors are mistaken for failures.
- **Privacy:** when a change affects what data is collected, stored, logged or sent to a third party, update `src/app/(de)/privacy/page.tsx` in the same PR.
- **UI text** exists in Swiss Standard German (`src/lib/i18n/de.ts`) and American English (`src/lib/i18n/en.ts`; see "Writing"), never as a literal in a component. `en.ts` must match the German dictionary's shape, so a missing string fails the type check: add every new string to both. SAC's fixed vocabulary (tour types, groups, statuses) is translated by code; free text from SAC (titles, names, details) and difficulty grades are never translated. The German source lists in `constants.ts` and `tour-type-pages.ts` stay German: the MCP endpoint reads them. Internal links go through `localePath(locale, path)`. Code, comments, commit messages and API/MCP descriptions are English, and so are identifiers, dictionary keys and URL slugs, even for Swiss concepts (`hiking_trail`, not `wanderweg`). Only values that must match SAC's data stay German (tour type codes, group names such as `Jugend`).
- **Report friction:** if something in the repo, its docs or the environment cost you time (a misleading instruction, a check that fails for no good reason, a missing permission), say so at the end of your final message to the user: what happened, and the smallest fix. Leave it out if there was nothing. Don't fix it in the same PR.

## Writing

- **German** (UI text): Swiss Standard German spelling and grammar: "ss", never "ß"; Swiss usage where it differs from Germany's (Velo, parkieren, Billett); quotation marks «…». Address the visitor with "du", never "Sie", including the privacy and legal pages. Free text from SAC is quoted as it is.
- **English** (code, identifiers, comments, docs, commit messages, API/MCP descriptions, `en.ts`): American English ("color", "license", "meter", "-ize"). Identifiers are ASCII only (ESLint `id-match`). Docs name UI elements in English, not in their German wording. Values that must match SAC's data or a published API stay as they are (`full_or_cancelled`).
- **Bullet lists:** when an item starts with a heading or label, put it in bold followed by a colon (`- **Label:** text`), in docs and on the content pages alike.
- `npm run lint:wording` checks what a pattern can catch: British spellings, "ß", and "Sie"/"Ihr" in German UI text.

## Code style

- Prettier formats code and config (`.prettierrc.json`; Markdown and the SAC fixtures are excluded in `.prettierignore`). Don't format by hand or argue with its output; the git hook and the Claude Code edit hook run it.
- TypeScript strict, no `any`, `import type` for type-only imports, braces on every `if`.
- Functional React components with named exports (Next's `page`/`layout`/route files are the exceptions); `"use client"` only where hooks or browser APIs are needed.
- Tailwind for styling. Accessibility target is WCAG 2.2 AA: keyboard support, visible focus, ARIA only where native semantics aren't enough, layouts that work at phone width.
- Unit tests live next to the code as `*.test.ts` (Vitest). Keep them deterministic: fake timers for dates and delays, mocks for Redis and `fetch`. When fixing a bug, add a test that fails without the fix.
- Parser tests run against saved, anonymized SAC pages in `src/server/scrape/__fixtures__/`. If SAC changes its markup, refresh them by hand with `node scripts/update-sac-fixtures.mjs` (2 requests to sac-uto.ch; never run it from tests or CI), check the diff for personal data, and fix the parser.
- Browser tests live in `e2e/` (Playwright, desktop and phone). The app server runs without Redis and with `SCRAPE_DISABLED=1`; tour data comes from fixtures in `e2e/fixtures.ts`. For pages that render tours on the server, `e2e/seeded.spec.ts` runs against a second app server that reads seeded tours from a fake, read-only Redis; `e2e/accounts.spec.ts` runs against a third with a writable fake Redis and Chromium's virtual passkey authenticator (all started by `e2e/start-servers.mjs`; the fake is `e2e/fake-upstash.ts`, which unit tests of `src/server/auth/` use too). Never let a test follow a redirect to Google: read the `Location` header instead. Every page also gets an axe WCAG 2.2 AA scan and a no-horizontal-scroll check, so new pages belong in `e2e/accessibility.spec.ts`.

## Git and releases

- Conventional Commits (`fix:`, `feat:`, `chore:` …). PRs are squash-merged, so the **PR title** becomes the commit that release-please reads: give it the right type (CI checks it, see CONTRIBUTING.md, "Commit messages"). release-please runs with a token from a GitHub App (`RELEASE_APP_ID` variable, `RELEASE_APP_PRIVATE_KEY` secret), not `GITHUB_TOKEN`, so the release PR's checks start without approval.
- A PR with a change that is visible on a page has screenshots in its description (`.claude/skills/verify-change/SKILL.md`).
- Commits must be signed. Never force-push to shared branches; to update a PR branch with `main`, merge rather than rebase.
- Keep PRs to one logical change.
- Keep PRs independent: start each from `main`, also when several are open at once. Build one on another only when it can't work without it, and say so in its description: once the first is squash-merged, the second conflicts wherever it changed the same lines again. Then merge `main` into it.
- Actions used in workflows are locked to exact commits in `.github/workflows/actions.lock` (CI checks it). After changing a `uses:` line, run `gh actions-lock` (extension: `gh extension install github/gh-actions-lock`) and commit the lockfile with the workflow. Never edit the lockfile by hand, except in Claude Code's cloud sessions as `CLAUDE.md` describes.

## Kept in step with Gipfelfenster

UtoTouren and Gipfelfenster (<https://github.com/weiligao/gipfelfenster>) share their tooling, copied by hand. When you change one of these files, make the same change in the other repo, or say in the PR why not.

- **The same in both:** `lefthook.yml`, `tsconfig.json`, `.github/dependabot.yml`, `.markdownlint-cli2.jsonc`, `.claude/hooks/fix-edited-file.mjs`, `.claude/hooks/verify-on-stop.mjs`, `.claude/hooks/guard-gh-api.mjs`, `scripts/check-mermaid.mjs`, `.github/workflows/claude.yml`, `.github/workflows/pr-title.yml`.
- **A few lines differ, the rest is shared:** `eslint.config.mjs`, `knip.json`, `.prettierignore`, `.dependency-cruiser.cjs`, `scripts/check-wording.mjs`, `scripts/check-doc-paths.mjs`, `.github/workflows/claude-code-review.yml`.
- **Same purpose, written per repo:** `.claude/skills/verify-change/SKILL.md`, `.claude/skills/privacy-check/SKILL.md`, the CI and release workflows, `/api/health` with `health.yml`, the error and not-found pages.
