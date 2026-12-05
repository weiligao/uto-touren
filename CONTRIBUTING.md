# Contributing to UtoTouren

Thank you for taking the time to contribute! Whether you're fixing a bug, improving accessibility, or proposing a new feature, you're welcome here.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Reporting Bugs](#reporting-bugs)
- [Suggesting Features](#suggesting-features)
- [Development Setup](#development-setup)
- [Pull Request Process](#pull-request-process)
- [Commit Messages](#commit-messages)
- [Code Style](#code-style)
- [Testing](#testing)
- [Security Vulnerabilities](#security-vulnerabilities)

## Code of Conduct

This project follows the [Contributor Covenant](https://www.contributor-covenant.org/version/2/1/code_of_conduct/) Code of Conduct. By participating, you agree to uphold a respectful and inclusive environment. Unacceptable behaviour can be reported to the maintainer directly via GitHub.

## Reporting Bugs

Before opening an issue, please:

1. Search [existing issues](https://github.com/weiligao/uto-touren/issues) to avoid duplicates.
2. Reproduce the problem on the latest `main` branch.

When filing a bug report, include:

- A clear, descriptive title.
- What happened (the actual behaviour).
- What you expected to happen instead.
- Steps to reproduce (numbered list).
- Browser, OS, and version.
- Relevant console errors or screenshots.

## Suggesting Features

Open a [GitHub Discussion](https://github.com/weiligao/uto-touren/discussions) for general ideas, or use the [feature request template](https://github.com/weiligao/uto-touren/issues/new?template=feature_request.md) to open an issue. Describe:

- The problem you're trying to solve.
- Your proposed solution or idea.
- Any alternatives you've considered.

## Development Setup

Use Node.js 26, the version CI and production run (`.nvmrc`, `engines` in `package.json`).

```bash
git clone https://github.com/weiligao/uto-touren.git
cd uto-touren
nvm use              # or any version manager that reads .nvmrc
npm install
npm run dev          # http://localhost:3000
```

`npm install` also installs git hooks ([lefthook](https://lefthook.dev), configured in `lefthook.yml`): lint and type check on commit, tests on push. Skip them once with `--no-verify`, or turn them off on your machine with `LEFTHOOK=0`.

Coding agents: see [AGENTS.md](AGENTS.md). Claude Code also picks up `CLAUDE.md` and the shared settings in `.claude/`.

### Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm run lint` | Run ESLint |
| `npm run format` | Format with Prettier (`format:check` only checks, as CI does) |
| `npm run typecheck` | Type-check with TypeScript |
| `npm run lint:architecture` | Check layering rules (dependency-cruiser) |
| `npm run lint:unused` | Find unused files, exports and dependencies (knip) |
| `npm test` | Run Vitest tests |
| `npm run test:coverage` | Vitest with coverage; fails below the floors for `src/lib` and `src/server` in `vitest.config.ts` |
| `npm run test:e2e` | Browser tests with accessibility scans (Playwright; first run `npx playwright install chromium`) |
| `npm run generate-icons` | Regenerate app icons (apple-icon, 512 px) |
| `npm run generate-og-image` | Regenerate the link preview images |

Before opening a PR, run at least `npm run lint`, `npm run typecheck` and `npm test`, and `npm run build` when you touched pages, routes, config or caching. CI runs lint, formatting, type check, architecture rules, unused code, tests with coverage, the build and the browser tests.

### Tour data for local development

The dev server needs no configuration to start, but without one of the setups below it has no cache, and the first page load after each start scrapes sac-uto.ch live. Pick one:

| Setup in `.env.local` | Tour data | Requests to sac-uto.ch | For |
|---|---|---|---|
| **Read-only Redis** (recommended) | Real data from the production cache | None | Maintainers (needs access to the Upstash database) |
| `SCRAPE_DISABLED=1` | None: tour lists don't load | None | Everyone else, for layout and text changes (the browser tests in `e2e/` use fixture data) |
| Nothing | Scraped live on every dev-server restart | Tens per year shown | Avoid |

**Read-only Redis:**

1. In the Vercel dashboard, open Storage → `upstash-kv-uto-touren` → **Open in Upstash**. On the database page, copy the REST URL and the **read-only** token.
2. Create `.env.local` in the repository root (git ignores it):

   ```bash
   KV_REST_API_URL=https://<database>.upstash.io
   KV_REST_API_READ_ONLY_TOKEN=<read-only token>
   ```

3. Restart `npm run dev`.

Under `npm run dev` (and in PR preview deployments), the app uses the read-only token whenever it is set, so it can read the production cache but never write to it. A year that is missing from the cache is not scraped: it fails to load (503), because neither the scrape lock nor the result could be stored. Rate limits can't be stored in Redis either, so each server instance counts requests in memory instead.

Don't use `vercel env pull` for this: the Upstash variables in Vercel are Secrets and include the read-write token, which doesn't belong on your machine. Copy the two values by hand instead. Don't put `KV_REST_API_TOKEN` or `CRON_SECRET` in `.env.local`. Without `CRON_SECRET`, the cron endpoint needs no authorization under `npm run dev`.

To write to production Redis from your machine on purpose (maintainers only), see [Refreshing or Repairing the Cache by Hand](README.md#refreshing-or-repairing-the-cache-by-hand) in the README.

### Tour data for local development

The dev server needs no configuration to start, but without one of the setups below it has no cache, and the first page load after each start scrapes sac-uto.ch live. Pick one:

| Setup in `.env.local` | Tour data | Requests to sac-uto.ch | For |
|---|---|---|---|
| **Read-only Redis** (recommended) | Real data from the production cache | None | Maintainers (needs access to the Upstash database) |
| `SCRAPE_DISABLED=1` | None: tour lists don't load | None | Everyone else, for layout and text changes (the browser tests in `e2e/` use fixture data) |
| Nothing | Scraped live on every dev-server restart | Tens per year shown | Avoid |

**Read-only Redis:**

1. In the Vercel dashboard, open Storage → `upstash-kv-uto-touren` → **Open in Upstash**. On the database page, copy the REST URL and the **read-only** token.
2. Create `.env.local` in the repository root (git ignores it):

   ```bash
   KV_REST_API_URL=https://<database>.upstash.io
   KV_REST_API_READ_ONLY_TOKEN=<read-only token>
   ```

3. Restart `npm run dev`.

Under `npm run dev` (and in PR preview deployments), the app uses the read-only token whenever it is set, so it can read the production cache but never write to it. A year that is missing from the cache is not scraped: it fails to load (503), because neither the scrape lock nor the result could be stored. Rate limits can't be stored in Redis either, so each server instance counts requests in memory instead.

Don't use `vercel env pull` for this: the Upstash variables in Vercel are Secrets and include the read-write token, which doesn't belong on your machine. Copy the two values by hand instead. Don't put `KV_REST_API_TOKEN` or `CRON_SECRET` in `.env.local`. Without `CRON_SECRET`, the cron endpoint needs no authorization under `npm run dev`.

**Writing to production Redis locally** (maintainers only, rarely): only when you mean to change production data, for example to refresh or repair the cache by running the nightly job by hand, or to test rate limiting.

1. In `.env.local`, comment out `KV_REST_API_READ_ONLY_TOKEN` and add `KV_REST_API_TOKEN` with the read-write token from the same Upstash page. With no read-only token set, the dev server uses the read-write token.
2. Restart `npm run dev` and call the endpoint you need; see [API endpoints](README.md#api-endpoints).
3. Afterwards, delete `KV_REST_API_TOKEN`, restore the read-only token, and restart again.

Coding agents never do this unless asked.

## Pull Request Process

1. **Open or find an issue** for the change you want to make.
2. **Create a branch from the issue** using the "Create a branch" button on the issue page. GitHub will name it `<issue-number>-short-title` and automatically link the branch to the issue.
3. Fork the repo if you don't have write access, then check out the branch locally:
   ```bash
   git fetch origin
   git checkout <issue-number>-short-title
   ```
4. Keep PRs focused. **One logical change per PR** — avoid mixing unrelated fixes.
5. **Update tests** for any logic changes in `src/lib/`.
6. Open a PR from your branch. Because the branch was created from the issue, GitHub links them automatically via the Development sidebar. This repo has auto-close enabled, so the issue will close automatically when the PR merges.
7. A maintainer will review your PR. Please respond to feedback promptly or let us know if you need more time.

## Commit Messages

All commits must be **signed** with a GPG or SSH key. See [GitHub's guide on signing commits](https://docs.github.com/en/authentication/managing-commit-signature-verification/signing-commits) to set this up. Unsigned commits will be blocked by branch protection rules.

This project uses [release-please](https://github.com/googleapis/release-please) to automate versioning, releases, and changelog generation. It reads commit types to determine the next semantic version, so consistent prefixes are essential. Follow the [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) specification:

```
<type>(optional scope): <short summary>

[optional body]

[optional footer(s)]
```

The most important prefixes are:

| Type | When to use | SemVer impact |
|------|-------------|---------------|
| `fix:` | Bug fix | Patch |
| `feat:` | New feature | Minor |
| `feat!:` / `fix!:` / `<type>!:` | Breaking change (indicated by `!`) | Major |

Use the imperative mood in the summary: **"add calendar swipe"**, not ~~"added calendar swipe"~~.

Every PR runs the checks in `.github/workflows/ci.yml` and gets a Vercel preview deployment. After each merge, `release.yml` runs the same checks on `main` again, because a PR doesn't have to be up to date with `main` to be merged. Merging the release PR deploys to production only when those checks pass.

## Code Style

- **Functional React components** only — no class components.
- **Named exports** only — use `export function Foo`, never `export default`.
- **PascalCase file names** for components — e.g. `CalendarView.tsx`.
- **`'use client'` directive** — add it at the top of any component that uses React hooks.
- **No `any`** — TypeScript strict mode is enabled; give everything a proper type.
- **`import type`** for type-only imports — e.g. `import type { Tour } from '@/lib/types'`.
- **Tailwind CSS** for all styling — avoid inline `style` props unless positioning requires dynamic values.
- **Accessibility first** — all interactive elements need keyboard support, ARIA labels where semantics are insufficient, and sufficient colour contrast (WCAG 2.2 AA).

## Testing

Unit tests use [Vitest](https://vitest.dev). Test files live alongside the code they cover and follow the `*.test.ts` naming convention (e.g. `src/lib/utils.test.ts`, `src/app/api/scrape/route.test.ts`).

- Add a test for every new utility function or non-trivial logic change.
- Tests must be deterministic — avoid `Date.now()` or `Math.random()` without mocking.
- All existing tests must continue to pass: `npm test`.
- Tests must never send requests to sac-uto.ch: mock `fetch` instead. Parser tests use saved, anonymised SAC pages in `src/server/scrape/__fixtures__/`; refresh them by hand with `node scripts/update-sac-fixtures.mjs` when SAC changes its markup.
- Browser tests (Playwright) live in `e2e/` and run with `npm run test:e2e` (first run `npx playwright install chromium`). They build the app and start it without Redis and with `SCRAPE_DISABLED=1`; tour data comes from fixtures. They cover desktop and phone widths, check every page with axe (WCAG 2.2 AA), and check that no page scrolls sideways.

## Security Vulnerabilities

**Please do not open public issues for security vulnerabilities.**

Report them privately to the maintainer via [GitHub private vulnerability reporting](https://github.com/weiligao/uto-touren/security/advisories/new). Include a description, steps to reproduce, and potential impact. You'll receive a response within 72 hours.
