# AGENTS.md

UtoTouren is a Next.js app that scrapes the public tour listing of SAC-Sektion Uto (sac-uto.ch), caches it in Upstash Redis, and lets people filter tours, export them to calendars, and query them over MCP.

Read the section of [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) before changing its part: "Code layers" for what is in which file, "Data storage" for the cache and the accounts, "Where sac-uto.ch is contacted" for anything that scrapes, "API endpoints" for a route, "Deployment" for a release or a preview. What comes next is in [docs/ROADMAP.md](docs/ROADMAP.md): read it before building something planned.

## Commands

The scripts are in `package.json`. What they don't tell you:

- **Run the app:** `npm run dev:sample` (<http://localhost:3000>) serves made-up tours from memory. `npm run dev` starts without configuration, but then scrapes sac-uto.ch. First set the read-only Redis token or `SCRAPE_DISABLED=1` in `.env.local` (CONTRIBUTING.md, "Tour data for local development").
- **One test file:** `npx vitest run path/to/file.test.ts`.
- **Markdown:** `npm run lint:md -- --fix` fixes what markdownlint can; Prettier doesn't format Markdown.
- **Browser tests:** `npm run test:e2e` needs, once, `npx playwright install chromium`; Claude Code's cloud sessions skip the install and use their own Chromium (`playwright.config.ts`).
- **Done:** a change is done when the checks in `.claude/skills/verify-change/SKILL.md` pass. `npm run check` runs the npm checks CI runs before its build.

## Architecture

Redis holds the scraped tours, the accounts and the rate-limit counters; Vercel serves the app and runs the nightly job that refreshes the tours. Past years are cached permanently; the current and next year expire after 7 days and are refreshed nightly.

- **`src/lib/`:** pure logic that runs anywhere, importing only `src/lib/`.
- **`src/server/`:** server-only code; every file starts with `import "server-only";`. Never imports `src/app/`.
- **`src/app/`:** routes, pages and components; browser code fetches from API routes and never imports `src/server/`.
- **Two languages, one root layout each:** German pages in `(de)/` at the site root, English pages in `(en)/en/`. Page bodies are shared views in `views/` that take a `locale`, so a route file is a one-line wrapper. The MCP page's prose is written per language in its two page files; keep both in step.

`npm run lint:architecture` enforces the imports; ARCHITECTURE "Code layers" has the details.

## Deployment, and what it rules out

The app runs on Vercel Hobby (non-commercial), deployed by GitHub Actions: a preview for a PR once the owner approves it (not needed for merging; all projects in the Vercel team share the plan's limit of 100 deployments a day), behind Vercel Authentication and with a read-only Redis token, and production (`uto-touren.vercel.app`, the only public deployment) when a release-please release passes the checks on `main` and the owner approves the deployment. The read-only token is used only in previews and under `npm run dev`, so whatever happens under it affects the owner, not visitors.

Write code and tests for what can happen in this setup, not for what it rules out, such as visitors abusing a preview or the missing rate limits under the read-only token. Add a guard, fallback or retry only for a production scenario you can name. If such an assumption matters to the code, note it in one comment.

## Rules

- **Tests and builds stay offline:** they make no requests to sac-uto.ch; mock `fetch` (see `src/server/scrape/scraper.test.ts`) and use saved, anonymized fixtures. A build that scrapes is a bug: check its log for `Scrape 20xx offset=` lines.
- **Code that can scrape is protected:** read the cache first, and rate limit or lock anything public visitors can trigger in production. Previews and `npm run dev` only need what read-only mode gives them: no tour list scraping. Rate limits fail open there by design, and tour detail pages are still fetched.
- **Secrets live in environment variables** (ARCHITECTURE "Environment variables"); never read, print or commit `.env*` files. The repo is public: no personal data in code, fixtures, logs or commit messages, except, on purpose, the owner's name as the site's author.
- **Production data:** `npm run dev` uses the read-only Redis token when `KV_REST_API_READ_ONLY_TOKEN` is set, so it can't write to production Redis. Never ask for or use the read-write token locally, and never call `/api/cron/warm-cache` (a real scrape), unless the user asks.
- **Privacy:** when a change affects what is collected, stored, logged or sent to a third party, use the `privacy-check` skill and update `src/app/(de)/privacy/page.tsx` in the same PR.
- **UI text** lives in `src/lib/i18n/` (`de.ts` is the dictionary, `en.ts` matches its shape), never as a literal in a component: add every new string to both. The German-only content pages (privacy, legal) write theirs inline. Internal links go through `localePath(locale, path)`.
- **SAC's words:** its fixed vocabulary (tour types, groups, statuses) is translated by code; its free text (titles, names, details) and difficulty grades are never translated. The German source lists in `constants.ts` and `tour-type-pages.ts` stay German: the MCP endpoint reads them.
- **Swallowed errors while rendering:** in a `catch` that doesn't rethrow, in code that can run while a page renders, call `unstable_rethrow(err)` first. Otherwise Next's internal errors are mistaken for failures.
- **Report friction:** if the repo, its docs or the environment cost you time (a misleading instruction, a check that fails for no good reason, a missing permission), end your final message to the user with what happened and the smallest fix. Don't fix it in the same PR.

## Roadmap

Before a change with large architectural impact (the schema, access, an interface, a module others build on), check the design against everything planned in `docs/ROADMAP.md`, also for later: it has to extend and scale to it without a rewrite. If it doesn't, change the design, or say in the PR what would have to be redone and why that is acceptable.

`docs/ROADMAP.md` holds only what is planned, with the decisions and findings a later change needs (numbers with their date, sources, terms). Keep it current in the same PR as the change:

- **Shipped:** delete the item; how it works goes to ARCHITECTURE.md.
- **Decided, found or postponed on the way:** add it. What is agreed for later in a conversation goes into the next PR, or into a docs PR if there is none.

## Writing

- **Brief:** keep every text, on the website and in the repo, as short as it can be and still be clear. Say things once, leave out what the context already shows, and don't lengthen a text you edit without need. A link to another site names only its destination («sbb.ch», not «Auf sbb.ch»). Never shorten away a fact someone relies on: a limit, a retention time, a legal basis, a license, a safety note.
- **Up to date:** when a change makes a doc wrong or incomplete, correct it in the same PR. The README's "Documentation" section lists every document with its topics; a new document goes in there.
- **Same wording in both repos:** see "Kept in step".
- **German** (UI text): Swiss Standard German: "ss", never "ß"; Swiss usage (Velo, parkieren, Billett); quotation marks «…»; the visitor is "du", never "Sie", also on the privacy and legal pages.
- **Plain language** (UI text): somebody new to the SAC and to mountain tours must understand every text. Short sentences, one thought each. Use the everyday word, and explain a technical term where it appears.
- **Same words** (UI text): one thing has one name in each language, on every page, button and message, and the same one in Gipfelfenster for what both have. Before you choose a word, search the dictionary for the one in use: «Versuche es noch einmal», not in other places «erneut» or «nochmals».
- **Correct** (UI text): no mistakes in spelling or grammar, in any language. Read each text once more in its language before you finish; a check can't judge grammar.
- **Tone** (UI text): simple and matter-of-fact, neither chatty nor formal. Everyday words in full sentences; buttons and labels may be shorter. No colloquial words, spoken short forms or jokes:
  - «Das hat nicht funktioniert», not «Das hat nicht geklappt»
  - «{name} hat keinen Zugang mehr», not «{name} ist nicht mehr dabei»
  - «Sende ihn nur Personen, die …», not «Schick ihn nur Leuten, die …»
- **Capital letters** (UI text): a text that stands on its own starts with one, also a label or a single word in a table: «Leicht», not «leicht». In English, only the first word: “Hidden tours”, not “Hidden Tours”. Web addresses, numbers and units stay as they are.
- **English** (code, identifiers, comments, docs, commit messages, API and MCP descriptions, `en.ts`): American English. Identifiers, dictionary keys and URL parameters are English and ASCII only, even for Swiss concepts, and so are URL slugs (`hiking_trail`, not `wanderweg`). Only values that must match SAC's data or a published API stay as they are (tour type codes, group names such as `Jugend`, `full_or_cancelled`). Docs name UI elements in English, not in their German wording.
- **Labeled bullets:** an item that starts with a label has it in bold with a colon (`- **Label:** text`), in docs and on the content pages.
- **Check:** `npm run lint:wording` catches British spellings, and "ß", "Sie" and "Ihr" in German UI text. It also catches wrong quotation marks and three dots instead of "…". Capital letters, spelling and grammar are checked by reading.

## Code

Beyond what ESLint, TypeScript strict and Prettier (run on every edit) enforce:

- **React:** functional components with named exports (Next's `page`, `layout` and route files excepted); `"use client"` only where needed; Tailwind for styling.
- **Accessibility:** WCAG 2.2 AA: keyboard support, visible focus, ARIA only where native semantics aren't enough, layouts that work at phone width. Every page goes into `e2e/accessibility.spec.ts`.
- **Tests:** unit tests next to the code as `*.test.ts` (Vitest), deterministic (fake timers, mocks for Redis and `fetch`); browser tests in `e2e/` (Playwright, desktop and phone), with tour data from `e2e/fixtures.ts`; CONTRIBUTING "Testing" describes the servers they run against. Never let a test follow a redirect to Google: read the `Location` header instead. A bug fix comes with a test that fails without it.
- **SAC's markup:** parser tests run against saved, anonymized SAC pages in `src/server/scrape/__fixtures__/`. If SAC changes its markup, refresh them by hand with `node scripts/update-sac-fixtures.mjs` (2 requests to sac-uto.ch; never run it from tests or CI), check the diff for personal data, and fix the parser.

## Git

- **Commits:** Conventional Commits, signed.
- **PRs:** one logical change each, saying how it was checked. They are squash-merged, so the PR title is the commit release-please reads (CI checks its type). A change that is visible on a page has screenshots in the description (`.claude/skills/verify-change/SKILL.md`).
- **Opening a PR:** only once the work is finished, with the template's checklist filled in. A draft only means "must not be merged yet".
- **Until a PR is merged,** whoever opened it watches it: fix failing checks, merge `main` if there are conflicts, and keep the description and the checklist true after each push.
- **Review comments:** handle each one without being asked: fix it or not, reply with what was changed or why nothing was, and only then resolve it.
- **Independent PRs:** start each from `main`. Build one on another only when it can't work without it, and say so in its description; after the first is squash-merged, merge `main` into the second.
- **Branches:** shared branches are never force-pushed; update a PR by merging `main` into it.
- **Actions:** locked to exact commits in `.github/workflows/actions.lock` (CI checks it). After changing a `uses:` line, run `gh actions-lock` (extension: `gh extension install github/gh-actions-lock`) and commit the lockfile with the workflow. Never edit the lockfile by hand, except in Claude Code's cloud sessions as `CLAUDE.md` describes.

## Kept in step with Gipfelfenster

UtoTouren and Gipfelfenster (<https://github.com/weiligao/gipfelfenster>) share their tooling and the common parts of their pages and docs, copied by hand. When you change one of these, make the same change in the other repo, or say in the PR why not.

- **Pages with shared wording:** the privacy, legal and MCP pages, and in the dictionaries the footer, the appearance switch and the error and not-found texts. Sections that both have keep the same title, order and wording; only what is particular to one site differs.
- **The same in both:** `lefthook.yml`, `tsconfig.json`, `.github/dependabot.yml`, `.markdownlint-cli2.jsonc`, `.claude/hooks/fix-edited-file.mjs`, `.claude/hooks/verify-on-stop.mjs`, `.claude/hooks/guard-gh-api.mjs`, `scripts/check-mermaid.mjs`, `.github/workflows/claude.yml`, `.github/workflows/pr-title.yml`, `CODE_OF_CONDUCT.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/`.
- **A few lines differ, the rest is shared:** `eslint.config.mjs`, `knip.json`, `.prettierignore`, `.dependency-cruiser.cjs`, `scripts/check-doc-paths.mjs`, `scripts/check-wording.mjs`, `.github/workflows/claude-code-review.yml`.
- **Docs with shared wording:** `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `SECURITY.md`, `.claude/skills/verify-change/SKILL.md`, `.claude/skills/privacy-check/SKILL.md`. The same rule applies. `docs/ARCHITECTURE.md`, `docs/ROADMAP.md` and `README.md` are about one project each; sections that both have keep the same name, order and table columns. The introductions of `docs/ARCHITECTURE.md` and `docs/ROADMAP.md` have the same wording in [Pica](https://github.com/weiligao/pica) too. The rules "Same words", "Tone" and "Capital letters" are the same in [Pica](https://github.com/weiligao/pica) too.
- **Same purpose, written per repo:** the CI and release workflows, `/api/health` with `health.yml`.
