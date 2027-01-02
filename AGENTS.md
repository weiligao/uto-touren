# AGENTS.md

UtoTouren is a Next.js app that scrapes the public tour listing of SAC-Sektion Uto (sac-uto.ch), caches it in Upstash Redis, and lets people filter tours, export them to calendars, and query them over MCP.

Read the section of [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing its part: "Code layers" for what is in which file, "Data storage" for the cache and the accounts, "Where sac-uto.ch is contacted" for anything that scrapes, "API endpoints" for a route, "Deployment" for a release or a preview. Read [docs/ROADMAP.md](docs/ROADMAP.md) before building something planned.

## Commands

What `package.json` doesn't tell you:

- **Run the app:** `npm run dev:sample` (<http://localhost:3000>) serves made-up tours from memory. `npm run dev` starts without configuration, but then scrapes sac-uto.ch. First set the read-only Redis token or `SCRAPE_DISABLED=1` in `.env.local` (CONTRIBUTING.md, "Tour data for local development").
- **One test file:** `npx vitest run path/to/file.test.ts`.
- **Browser tests:** `npm run test:e2e` needs, once, `npx playwright install chromium` (not in Claude Code's cloud sessions).
- **Done:** once the checks in `.claude/skills/verify-change/SKILL.md` pass.

## Architecture

Redis holds the scraped tours, the accounts and the rate-limit counters; Vercel serves the app and runs the nightly job that refreshes the tours. Past years are cached permanently; the current and next year expire after 7 days and are refreshed nightly.

- **`src/lib/`:** pure logic that runs anywhere, importing only `src/lib/`.
- **`src/server/`:** server-only code; every file starts with `import "server-only";`. Never imports `src/app/`.
- **`src/app/`:** routes, pages and components; browser code fetches from API routes and never imports `src/server/`.
- **Two languages, one root layout each:** German pages in `(de)/` at the site root, English pages in `(en)/en/`. Page bodies are shared views in `views/` that take a `locale`, so a route file is a one-line wrapper. The MCP page's prose is written per language in its two page files; keep both in step.

`npm run lint:architecture` enforces the imports; ARCHITECTURE "Code layers" has the details.

## Deployment, and what it rules out

The app runs on Vercel Hobby (non-commercial), deployed by GitHub Actions: previews, behind Vercel Authentication and with a read-only Redis token, and production (`uto-touren.vercel.app`, the only public deployment), each only once the owner approves it (CONTRIBUTING.md). The read-only token is used only in previews and under `npm run dev`, so whatever happens under it affects the owner, not visitors.

Write code and tests for what can happen in this setup, not for what it rules out, such as visitors abusing a preview or the missing rate limits under the read-only token. Add a guard, fallback or retry only for a production scenario you can name; if the code relies on such an assumption, note it in one comment.

## Rules

- **Private:** the repo is public. No real personal data, and no facts about the owner, their family or the app's users in code, tests, fixtures, logs, docs, screenshots, branch names, commits, PRs or comments. Write decisions down without who made them or a personal reason. The only exception is the owner's name as the site's author.
- **Simple solutions:** the simplest one that does the job and is easy to maintain. More complexity needs a benefit worth its cost; name it in the PR. No tool, service or shared package until something needs it; say so if a platform in use is likely to add the feature itself.
- **Ask the owner first** before adding a service, connector, stored key, allowed network address, or new estimate or rating (not sums or conversions). For an outside service, say who runs it, how old it is, what it costs, and whether data can be deleted.
- **Costs:** keep them low, but never by skipping a check or a test: tokens of agents (read only the section you need, rerun only what failed), hosting (the free plans' limits), and use (short answers of the MCP tools). Say in the PR if a change raises one.
- **Missing data:** say briefly that it is missing. Unknown never looks like zero, "none" or "fine".
- **Tests and builds stay offline:** they make no requests to sac-uto.ch; mock `fetch` (see `src/server/scrape/scraper.test.ts`) and use saved, anonymized fixtures. A build that scrapes is a bug: check its log for `Scrape 20xx offset=` lines.
- **Code that can scrape is protected:** read the cache first, and rate limit or lock anything public visitors can trigger in production. Previews and `npm run dev` only need what read-only mode gives them: no tour list scraping. Rate limits fail open there by design, and tour detail pages are still fetched.
- **Secrets live in environment variables** (ARCHITECTURE "Environment variables"); never read, print or commit `.env*` files.
- **Production data:** `npm run dev` uses the read-only Redis token when `KV_REST_API_READ_ONLY_TOKEN` is set, so it can't write to production Redis. Never ask for or use the read-write token locally, and never call `/api/cron/warm-cache` (a real scrape), unless the user asks.
- **Privacy:** when a change affects what is collected, stored, logged or sent to a third party, use the `privacy-check` skill and update `src/app/(de)/privacy/page.tsx` in the same PR.
- **UI text** lives in `src/lib/i18n/` (`de.ts` is the dictionary, `en.ts` matches its shape), never as a literal in a component: add every new string to both. The German-only content pages (privacy, legal) write theirs inline. Internal links go through `localePath(locale, path)`.
- **SAC's words:** its fixed vocabulary (tour types, groups, statuses) is translated by code; its free text (titles, names, details) and difficulty grades are never translated. The German source lists in `constants.ts` and `tour-type-pages.ts` stay German: the MCP endpoint reads them.
- **Swallowed errors while rendering:** in a `catch` that doesn't rethrow, in code that can run while a page renders, call `unstable_rethrow(err)` first. Otherwise Next's internal errors are mistaken for failures.
- **Speak up:** a request can be wrong or incomplete. If there is a better way, or something is missing, say so with the reason before building it. End your final message with what cost you time and what would improve the workflow, the code or the app: at most three things, each with the smallest first step, not built in the same PR.

## Design

ARCHITECTURE "Design" lists the shared parts and their files.

- **Simple:** understated and functional; no decoration, color or animation without a purpose.
- **Consistent:** the same thing looks and works the same on every page: buttons, forms, menus, filters, sorting, grouping, titles, messages. Extend the part that exists rather than build a second one.
- **Colors, charts and icons:** only the colors in `globals.css`. Red (`alert`) is for what failed, is missing or takes something away; the main button stays blue, "cancel" neutral. Meanings differ in shape, pattern or words, never only in color, and a legend shows exactly what is drawn.
- **No jumping:** the page stays where it is when something changes. Gray out a control that is useless for the moment, and say why; leave out what can't apply here.
- **Explanations** are short and open on a click. Always visible are only warnings, results, and what someone must know before they act.
- **Nothing twice:** related information stands together, and no page repeats another's. A back link leads to where somebody came from.
- **Filters:** a new one starts on "Any", so that entries without that value still show. Few, fixed choices are all visible; a list that grows opens on a click. A less common one goes under the advanced filters.

## Roadmap

Before a change with large architectural impact (the schema, access, an interface, a module others build on), check that the design can extend and scale to everything in `docs/ROADMAP.md` without a rewrite. If it can't, change it, or say in the PR what would have to be redone and why that is acceptable.

It holds only what is planned, with what a later change needs to know (numbers with their date, sources, terms). Keep it current in the same PR:

- **Shipped:** delete the item; how it works goes to ARCHITECTURE.md.
- **Decided, found, postponed or ruled out:** add it. The same for what a conversation leaves for later.

## Writing

For the website, docs, commits and PRs alike, unless marked.

- **Brief:** as short as it can be and still be clear. Say things once, and leave out what the context already shows. A link to another site names only its destination («sbb.ch», not «Auf sbb.ch»). Never shorten away a fact someone relies on: a limit, a retention time, a legal basis, a license, a safety note.
- **Up to date:** correct a doc in the same PR that makes it wrong or incomplete. The README lists every document with its topics.
- **German** (UI text): Swiss Standard German: "ss", never "ß"; Swiss usage (Velo, parkieren, Billett); quotation marks «…»; the visitor is "du", never "Sie".
- **Plain language:** short sentences, one thought each, everyday words. On the website, somebody new to the SAC and to mountain tours must understand every text: explain a technical term where it appears. Docs may use technical terms.
- **Same words:** one thing has one name in each language, in the app, the docs and the code. Before you choose one, look in [docs/GLOSSARY.md](docs/GLOSSARY.md), then in the dictionary: «Versuche es noch einmal», not in other places «erneut» or «nochmals». Add terms that are easily confused. New variables, columns and the like are named like the word in the app. Of two equally good words, take the one the code has; if the app's word changes later, rename code only where you rewrite it anyway.
- **Correct:** read each text once more for spelling and grammar, in its language; `npm run lint:wording` catches only patterns.
- **Tone:** simple and matter-of-fact, neither chatty nor formal. Full sentences; buttons and labels may be shorter. No colloquial words, spoken short forms or jokes: «Das hat nicht funktioniert», not «Das hat nicht geklappt».
- **English:** American English, also in code and API and MCP descriptions. Identifiers, dictionary keys and URL parameters are English and ASCII only, even for Swiss concepts, and so are URL slugs (`hiking_trail`, not `wanderweg`). Only values that must match SAC's data or a published API stay as they are (tour type codes, group names such as `Jugend`, `full_or_cancelled`). Docs name UI elements in English, not in their German wording.
- **Formatting:** titles and labels have a capital letter only on the first word, and titles no period. A list has one form throughout: full sentences or short phrases. A label at the start of an item is bold with a colon (`- **Label:** text`).
- **Slogan:** defined once, in the dictionary, and used word for word everywhere, also in the README.

## Code

Beyond what ESLint, TypeScript strict and Prettier (run on every edit) enforce:

- **React:** functional components with named exports (except Next's `page`, `layout` and route files); `"use client"` only where needed; Tailwind for styling.
- **Accessibility:** WCAG 2.2 AA: keyboard support, visible focus, ARIA only where HTML isn't enough, layouts that work at phone width. Every page goes into `e2e/accessibility.spec.ts`.
- **Tests:** unit tests next to the code as `*.test.ts` (Vitest), deterministic (fake timers, mocks for Redis and `fetch`); browser tests in `e2e/` (Playwright, desktop and phone), with tour data from `e2e/fixtures.ts`; CONTRIBUTING "Testing" describes the servers they run against. Never let a test follow a redirect to Google: read the `Location` header instead. A test fails when the behavior it covers changes: check that once by breaking the code. It tests what somebody relies on, not how the code works inside, and repeats no other test.
- **Easy to change:** each rule, limit or text lives in one place. Reuse what exists, and don't rely on how another part works inside. Merge what changes for the same reason, not what only looks alike.
- **Fast:** a page shows its content without waiting for scripts, and loads only what it needs. Heavy work runs ahead of time.
- **SAC's markup:** parser tests run against saved, anonymized SAC pages in `src/server/scrape/__fixtures__/`. If SAC changes its markup, refresh them by hand with `node scripts/update-sac-fixtures.mjs` (2 requests to sac-uto.ch; never run it from tests or CI), check the diff for personal data, and fix the parser.

## Git

- **Before starting:** look at the open PRs and branches, as others work on the repo too.
- **Commits:** Conventional Commits, signed.
- **PRs:** one small, logical change each, from `main` unless it needs another PR, opened once the work is finished, with the template filled in and what the owner should check. The title becomes the commit on `main` that release-please reads. A draft only means "must not be merged yet".
- **Until it is merged,** whoever opened a PR fixes failing checks and conflicts, and keeps the description true.
- **Review comments:** without being asked, fix each or not, reply with what changed or why nothing did, then resolve it.
- **Branches:** update by merging `main`; never force-push a shared one.
- **Actions:** after changing a `uses:` line, run `gh actions-lock` (`gh extension install github/gh-actions-lock`) and commit the lockfile; in Claude Code's cloud sessions, `CLAUDE.md` says how.

## Kept in step

The files listed in [CONTRIBUTING.md](CONTRIBUTING.md), "Kept in step", are the same in the owner's other repositories. When you change one, make the same change in each of them that you have access to, and say in the PR where it is still missing.
