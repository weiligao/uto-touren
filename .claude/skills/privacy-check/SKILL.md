---
name: privacy-check
description: Check a UtoTouren change for privacy impact and keep the privacy page accurate. Use when a change collects, stores, logs, or sends data to a third party (new Redis keys, logging request data such as IPs or headers, analytics, a new external service or region, rate limiting, cookies or browser storage), when committing captured third-party content such as test fixtures, or when asked about privacy or data protection.
---

# Privacy check

UtoTouren's privacy page (`src/app/(de)/privacy/page.tsx`, Swiss nDSG) promises data minimization. Every change that affects what data is handled must keep that page true, in the same PR.

## 1. What does the change handle?

Answer each for the change at hand:

- **Collected:** does it read anything about the visitor (IP, headers, user agent, location, identifiers)?
- **Stored:** does anything new go into Redis, cookies, `localStorage`, or files? For how long (TTL)? Keyed by what?
- **Logged:** does it log request data? Client IPs must not appear in our logs (Vercel's request logs already have them).
- **Sent:** does it call a new external service, or send data to a new region?
- **Published:** does it commit third-party content (e.g. pages captured from sac-uto.ch as test fixtures)?

If every answer is "no", say so and stop.

## 2. Keep identifiers minimal

- Never store raw IPs. Rate limiting uses a truncated HMAC of the IP (`src/server/rate-limit.ts`); reuse it.
- Give stored per-visitor data the shortest TTL that works.
- Don't log request bodies, search terms, or tour leader names.
- Fixtures from sac-uto.ch must be anonymized (`scripts/update-sac-fixtures.mjs`: leader names replaced, contact data removed, only the parts the parser reads). Review the diff for names, e-mail addresses and phone numbers before committing.

## 3. Update the privacy page

Find the matching section and update it in Swiss Standard German (de-CH, "ss" not "ß"):

| Change | Section |
|---|---|
| New data we store or process ourselves | "Überblick" and "Von uns selbst erhobene Daten" |
| Rate limiting, MCP endpoint | "Anfragebegrenzung und MCP-Schnittstelle" |
| New service, provider or region (hosting: Vercel; database: Upstash, Frankfurt) | "Internationale Datenübermittlung", naming the legal basis (adequacy under Anhang 1 DSV, Swiss-U.S. DPF, or SCCs) |
| Data shown from sac-uto.ch (e.g. tour leader names) | "Drittanbieter-Datenquelle" |

Update `Stand: <Monat Jahr>` at the top when the content changes. Check claims against the code: a statement like "kept for about two minutes" must match the actual TTL.

## 4. Report

State what data the change handles, what was minimized, and which privacy page sections were updated (or why none needed to be).
