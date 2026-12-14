---
name: verify-change
description: Verify a code change in UtoTouren before calling it done, committing, or opening a PR. Use after implementing a fix, feature or refactor, when asked to "check", "verify" or "test" a change, and before saying work is complete. Runs the right checks for what changed and confirms new tests actually catch the bug.
---

# Verify a change

Pick the checks from what the change touched, run them, and report the results with exit codes. Don't say a change is done until every applicable check passes.

## 1. Always

Run each command on its own and check its **exit code** (`echo $?`). Don't judge by the last line of output: a crash and a pass can both end in a blank line.

```bash
npm run lint; echo "lint: $?"
npm run typecheck; echo "typecheck: $?"
npm run lint:architecture; echo "architecture: $?"
npm run lint:unused; echo "unused: $?"   # if the script exists
npm run lint:md; echo "markdown: $?"
npm run lint:paths; echo "doc paths: $?"
npm run lint:wording; echo "wording: $?"
npm run lint:mermaid; echo "mermaid: $?"
npm test; echo "tests: $?"
```

## 2. Depending on what changed

| Changed | Also run |
|---|---|
| Pages, routes, `next.config.ts`, caching, anything in `src/server/` | `rm -rf .next && npm run build`, then check the log: `grep -c "Scrape 20[0-9][0-9] offset=" <log>` must be **0** (a build must never contact sac-uto.ch) |
| UI, client-side data loading, URL/filter state | `npm run test:e2e` (builds the app itself; first time: `npx playwright install chromium`) |
| A new page | Add it to `PAGES` in `e2e/accessibility.spec.ts` (axe scan and no horizontal scroll) |
| Runtime behavior against real data | `npm run dev` uses the **read-only** Redis token from `.env.local`. Never swap in the read-write token for this. Exercise the endpoint with `curl`. |
| Data collected, stored, logged or sent anywhere | Use the `privacy-check` skill |

## 3. Prove new tests can fail

For a bug fix, a test that passes both with and without the fix proves nothing. Run the new test once against the old code:

```bash
cp path/to/file.ts /tmp/fixed && git show origin/main:path/to/file.ts > path/to/file.ts
npx vitest run path/to/file.test.ts   # must fail
cp /tmp/fixed path/to/file.ts          # restore
```

(Use the session's scratchpad directory instead of `/tmp` when one is available.) For browser tests, rebuild between runs (`rm -rf .next`). Also check that assertions compare against real values: an empty expected string makes `toContainText` pass trivially.

## 4. Report

List each check with its result. Say plainly what was **not** verified (e.g. "not tested against real Redis: the local token is read-only") instead of implying it was.
