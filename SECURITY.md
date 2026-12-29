# Security policy

## Reporting a vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

Use [GitHub private vulnerability reporting](https://github.com/weiligao/uto-touren/security/advisories/new) to submit a report confidentially. Please include:

- A description of the vulnerability
- Steps to reproduce
- Potential impact

You will receive a response within 72 hours.

## Scope

UtoTouren shows the public tour listing of SAC-Sektion Uto and exports tours to calendars. An account is optional and has no name or email address: Redis holds its passkeys, a keyed hash of the Google account ID if Google is linked, hashes of its session tokens, and its favorites.

- **Sign-in and account routes** (`/api/auth`, `/api/account`, `/api/favorites`) are rate-limited, and every request that changes an account must come from the site itself or, when Google sends a visitor back, belong to a sign-in started there.
- **Public tour routes** (`/api/scrape`, `/api/tour-detail`, `/api/mcp`) answer from the cache first. What they may request from sac-uto.ch is limited by a lock per year or a rate limit per visitor.
- **The nightly job** (`/api/cron/warm-cache`) needs a secret.

## Supported versions

Only the latest release on `main` is maintained.
