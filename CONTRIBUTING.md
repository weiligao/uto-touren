# Contributing to UtoTouren

Thank you for contributing! Bug fixes, accessibility improvements and new features are all welcome.

## Table of contents

- [Code of conduct](#code-of-conduct)
- [Reporting bugs](#reporting-bugs)
- [Suggesting features](#suggesting-features)
- [Development setup](#development-setup)
- [Pull request process](#pull-request-process)
- [Commit messages](#commit-messages)
- [Code style](#code-style)
- [Testing](#testing)
- [Kept in step](#kept-in-step)
- [Security vulnerabilities](#security-vulnerabilities)

## Code of conduct

This project follows the [Contributor Covenant](CODE_OF_CONDUCT.md). Report unacceptable behavior to the maintainer via GitHub.

## Reporting bugs

1. Search [existing issues](https://github.com/weiligao/uto-touren/issues) to avoid duplicates.
2. Reproduce the problem on the latest `main` branch.
3. Use the [bug report template](https://github.com/weiligao/uto-touren/issues/new?template=bug_report.md). If a tour is shown wrongly, link it: every tour has a link to its original on sac-uto.ch.

## Suggesting features

Open a [GitHub Discussion](https://github.com/weiligao/uto-touren/discussions) for general ideas, or use the [feature request template](https://github.com/weiligao/uto-touren/issues/new?template=feature_request.md) to open an issue. Check [docs/ROADMAP.md](docs/ROADMAP.md) first: the idea may already be planned. Describe:

- The problem
- Your idea for solving it
- Alternatives you considered

## Development setup

Use Node.js 26 (`.nvmrc`), like CI and production.

```bash
git clone https://github.com/weiligao/uto-touren.git
cd uto-touren
nvm use              # or any version manager that reads .nvmrc
npm install
npm run dev:sample   # http://localhost:3000, with made-up tours
```

`npm install` also installs git hooks ([lefthook](https://lefthook.dev), configured in `lefthook.yml`): lint, format, type check, architecture rules and the docs checks on commit, tests on push. Skip them once with `--no-verify`, or turn them off on your machine with `LEFTHOOK=0`.

Coding agents: see [AGENTS.md](AGENTS.md).

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run dev:sample` | Development server with the made-up tours of the browser tests, in an in-memory stand-in for Redis |
| `npm run build` | Production build |
| `npm run check` | Run the npm checks CI runs before its build, and list the ones that failed |
| `npm run lint` | Run ESLint |
| `npm run format` | Format with Prettier (`format:check` only checks, as CI does) |
| `npm run typecheck` | Type-check with TypeScript |
| `npm run lint:architecture` | Check layering rules (dependency-cruiser) |
| `npm run lint:unused` | Find unused files, exports and dependencies (knip) |
| `npm run lint:md` | Lint Markdown (markdownlint; `-- --fix` fixes what it can) |
| `npm run lint:paths` | Check that file paths named in the docs exist |
| `npm run lint:wording` | Check American English spellings, "du" and "ss" in German, and the punctuation of each language |
| `npm run lint:mermaid` | Check that Mermaid diagrams in the docs parse |
| `npm test` | Run Vitest tests |
| `npm run test:coverage` | Vitest with coverage; fails below the floors for `src/lib` and `src/server` in `vitest.config.ts` |
| `npm run test:e2e` | Browser tests with accessibility scans (Playwright; first run `npx playwright install chromium`) |
| `npm run generate-icons` | Regenerate app icons (apple-icon, 512 px) |
| `npm run generate-contour-lines` | Regenerate the contour lines in the header and link previews |
| `npm run generate-og-image` | Regenerate the link preview images |

Before opening a PR, run `npm run check`, and `npm run build` when you touched pages, routes, config or caching. CI runs lint, formatting, the docs checks, type check, architecture rules, unused code, tests with coverage, the build and the browser tests.

### Tour data for local development

`npm run dev:sample` needs no configuration: it shows made-up tours, sends no requests to sac-uto.ch and ignores the Redis values in `.env.local`. Signing in with a passkey works; accounts and favorites are gone when it stops. Tour details don't load.

For real tours, use `npm run dev`. Without one of the setups below it has no cache, and the first page load after each start scrapes sac-uto.ch live:

| Setup in `.env.local` | Tour data | Requests to sac-uto.ch | For |
|---|---|---|---|
| **Read-only Redis** (recommended) | Real data from the production cache | None | Maintainers (needs access to the Upstash database) |
| `SCRAPE_DISABLED=1` | None: tour lists don't load | None | Seeing the pages without tours |
| Nothing | Scraped live on every dev-server restart | Tens per year shown | Avoid |

**Read-only Redis:**

1. In the Vercel dashboard, open Storage → `upstash-kv` → **Open in Upstash**. On the database page, copy the REST URL and the **read-only** token.
2. Create `.env.local` in the repository root (git ignores it):

   ```bash
   KV_REST_API_URL=https://<database>.upstash.io
   KV_REST_API_READ_ONLY_TOKEN=<read-only token>
   ```

3. Restart `npm run dev`.

Under `npm run dev` (and in PR preview deployments), the app uses the read-only token whenever it is set, so it can read the production cache but never write to it. A year that is missing from the cache is not scraped: it fails to load (503), because neither the scrape lock nor the result could be stored. Rate limits can't be recorded either and let every request through, with a logged warning. Signing in doesn't work there, because no session can be stored; `npm run test:e2e` covers it against a writable fake Redis.

Don't use `vercel env pull` for this: the Upstash variables in Vercel are Secrets and include the read-write token, which doesn't belong on your machine. Copy the two values by hand instead. Don't put `KV_REST_API_TOKEN` or `CRON_SECRET` in `.env.local`. Without `CRON_SECRET`, the cron endpoint needs no authorization under `npm run dev`.

To write to production Redis from your machine on purpose (maintainers only), see [Refreshing or repairing the cache by hand](docs/ARCHITECTURE.md#refreshing-or-repairing-the-cache-by-hand) in the architecture docs.

## Pull request process

1. **Open or find an issue** for the change, or name the item in [docs/ROADMAP.md](docs/ROADMAP.md) it belongs to.
2. Create a branch (from the issue with "Create a branch", or `git switch -c <type>/<short-title>`). Fork the repo if you don't have write access.
3. **One small, logical change per PR.** Look at the open ones first, so that nobody does the same work twice.
4. **Update tests** for any logic changes in `src/lib/` and `src/server/`.
5. **Try a change on a page** like a user would, at phone and desktop width.
6. **Fill in the template** with its checklist, and describe how the change was checked.
7. A maintainer reviews your PR. To update its branch, merge `main` rather than rebase, and don't force-push shared branches.

## Commit messages

All commits must be [signed](https://docs.github.com/en/authentication/managing-commit-signature-verification/signing-commits) with a GPG or SSH key; branch protection blocks unsigned ones.

[release-please](https://github.com/googleapis/release-please) makes versions, releases and the changelog from [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```text
<type>(optional scope): <short summary>

[optional body]

[optional footer(s)]
```

| Type | When to use | SemVer impact |
|------|-------------|---------------|
| `fix:` | Bug fix | Patch |
| `feat:` | New feature | Minor |
| `feat!:` / `fix!:` / `<type>!:` | Breaking change (indicated by `!`) | Major |

Use the imperative mood in the summary: **"add calendar swipe"**, not ~~"added calendar swipe"~~.

**The PR title is what counts:** PRs are squash-merged, and the commit on `main` takes the PR's title. `.github/workflows/pr-title.yml` fails if it doesn't start with `feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `build`, `ci`, `chore` or `revert`; to fix it, edit the title, without a new push.

Every PR runs the checks in `.github/workflows/ci.yml`. A Vercel preview deployment waits until the owner approves it in the workflow run ("Review deployments"); a PR can be merged without one. All projects in the Vercel team share the plan's limit of 100 deployments a day. After each merge, `release.yml` runs the same checks on `main` again, because a PR doesn't have to be up to date with `main` to be merged. Merging the release PR deploys to production only when those pass and the owner approves the deployment in the workflow run. The setup is described in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#deployment).

## Code style

Prettier and ESLint decide most questions; [AGENTS.md](AGENTS.md) has the full rules. In short:

- **Functional React components** with named exports (Next's `page`, `layout` and route files are the exceptions); a component's file has its name, in PascalCase.
- **`"use client"`** only where a component needs it.
- **No `any`**: TypeScript strict mode is on; **`import type`** for type-only imports; braces on every `if`.
- **Tailwind CSS** for styling.
- **UI text** in `src/lib/i18n/` (Swiss Standard German, "ss", never "ß"), never as a literal in a component.
- **Simple and consistent**: the simplest solution that does the job, and the shared buttons, filters and colors ([docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#design)). One thing has one name ([docs/GLOSSARY.md](docs/GLOSSARY.md)).
- **Accessibility first**: keyboard support, visible focus, layouts that work at phone width (WCAG 2.2 AA).

## Testing

Unit tests use [Vitest](https://vitest.dev). Test files live next to the code they cover as `*.test.ts`.

- Add a test for every new function or non-trivial logic change; when fixing a bug, add a test that fails without the fix.
- A test must fail when the behavior it covers changes. Break the code once to see it.
- Tests must be deterministic: fake timers for dates, mocks for Redis and `fetch`.
- Tests and builds never send requests to sac-uto.ch. Parser tests use saved, anonymized SAC pages in `src/server/scrape/__fixtures__/`; refresh them by hand with `node scripts/update-sac-fixtures.mjs` when SAC changes its markup.
- Browser tests (Playwright) live in `e2e/` and run with `npm run test:e2e` (first run `npx playwright install chromium`). They cover desktop and phone widths, check every page with axe (WCAG 2.2 AA), and check that no page scrolls sideways.
- The browser tests build the app and start it three times (`e2e/start-servers.mjs`):
  - without Redis and with `SCRAPE_DISABLED=1`, with tour data from `e2e/fixtures.ts`, for most tests;
  - with a fake, read-only Redis that holds seeded tours, for pages that render tours on the server (`e2e/seeded.spec.ts`);
  - with a writable fake Redis and Chromium's virtual passkey authenticator, for accounts (`e2e/accounts.spec.ts`). The fake is `e2e/fake-upstash.ts`, which the unit tests of `src/server/auth/` use too.

## Kept in step

These files are the same in the owner's other repositories, copied by hand:

- **The same:** `lefthook.yml`, `tsconfig.json`, `.markdownlint-cli2.jsonc`, `CODE_OF_CONDUCT.md`, `.claude/hooks/`, `scripts/check-mermaid.mjs`, `.github/dependabot.yml`, `.github/PULL_REQUEST_TEMPLATE.md`, `.github/ISSUE_TEMPLATE/`, `.github/workflows/claude.yml`, `.github/workflows/pr-title.yml`.
- **A few lines differ:** `eslint.config.mjs`, `knip.json`, `.prettierignore`, `.dependency-cruiser.cjs`, `scripts/check-doc-paths.mjs`, `scripts/check-wording.mjs`, `src/app/components/styles.ts`, `.github/workflows/claude-code-review.yml`.
- **Shared wording:** `AGENTS.md`, `CLAUDE.md`, `CONTRIBUTING.md`, `SECURITY.md`, the skills `verify-change` and `privacy-check`, the introductions of `docs/ARCHITECTURE.md`, `docs/ROADMAP.md` and `docs/GLOSSARY.md`, "Design" in `docs/ARCHITECTURE.md`, and the terms other apps use too. Sections that several have keep the same name, order and table columns.
- **Pages with shared wording:** privacy, legal and MCP, and in the dictionaries the footer, the appearance switch, signing in, and the error and not-found texts.
- **Same purpose, written per repository:** the CI and release workflows, `/api/health` with `health.yml`.

## Security vulnerabilities

Don't open public issues for them. Report them privately via [GitHub private vulnerability reporting](https://github.com/weiligao/uto-touren/security/advisories/new). See [SECURITY.md](SECURITY.md).
