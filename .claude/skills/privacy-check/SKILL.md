---
name: privacy-check
description: Check a UtoTouren change for privacy impact and keep the privacy page accurate. Use when a change collects, stores, logs, or sends data to a third party (new Redis keys, logging request data such as IPs or headers, analytics, a new external service or region, rate limiting, cookies or browser storage), when committing captured third-party content such as test fixtures, or when asked about privacy or data protection.
---

# Privacy check

UtoTouren is a public repo and a public site. It keeps personal data to a minimum, as its privacy page promises (Swiss nDSG), and the repo contains none.

## 1. What does the change handle?

Answer each for the change at hand:

- **Collected:** does it read anything about the visitor (IP, headers, user agent, location, identifiers, search input)?
- **Stored:** does anything new go into Redis, cookies or `localStorage`? For how long? Keyed by what?
- **Logged:** does it log request data or search parameters? Don't log IPs (Vercel's request logs already have them) or search input.
- **Sent:** does it call a new external service, or send data to a new region? What does the request contain?
- **Published:** does it commit third-party content (fixtures from sac-uto.ch)?

If every answer is "no", say so and stop.

## 2. Keep identifiers minimal

- Never store raw IPs. Rate limiting keys by a truncated HMAC of the IP, with the key in an environment variable (`src/server/rate-limit.ts`); reuse it.
- Give stored per-visitor data the shortest lifetime that works.
- Don't log request bodies, search terms, or tour leader names.
- Fixtures from sac-uto.ch must be anonymized (`scripts/update-sac-fixtures.mjs`: leader names replaced, contact data removed, only the parts the parser reads). Review the diff for names, e-mail addresses and phone numbers before committing.

## 3. Update the privacy page

The privacy page is `src/app/(de)/privacy/page.tsx`. Update it in the same PR when data flows change: what is stored, which third-party services receive which data, and where they are hosted. Find the matching section:

| Change | Section |
|---|---|
| New data we store or process ourselves | "Überblick" and "Von uns selbst erhobene Daten" |
| Accounts and sign-in, favorites | "Konto und Anmeldung" |
| Rate limiting, MCP endpoint | "Anfragebegrenzung und MCP-Schnittstelle" |
| New service, provider or region (hosting: Vercel; database: Upstash, Frankfurt) | "Internationale Datenübermittlung", naming the legal basis (adequacy under Anhang 1 DSV, Swiss-U.S. DPF, or SCCs) |
| Data shown from sac-uto.ch (e.g. tour leader names) | "Drittanbieter-Datenquelle" |

Update `Stand: <Monat Jahr>` at the top when the content changes. Check claims against the code: a stated retention time must match the actual one.

## 4. Report

State what data the change handles, what was minimized, and what was updated on the privacy page (or why nothing needed to be).
