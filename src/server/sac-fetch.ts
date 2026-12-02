/** Shared constants for API routes that fetch from sac-uto.ch. */

import "server-only";
import packageJson from "../../package.json";

/** Timeout (ms) for fetch requests to SAC. Prevents hanging on slow/blocked responses. */
export const FETCH_TIMEOUT_MS = 10_000;

/** Cache TTL in seconds for the current/next year. Cron refreshes daily; 7-day TTL keeps Redis warm for resilience if SAC is down. */
export const CACHE_REVALIDATE_SECONDS = 604_800; // 7 days

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://uto-touren.vercel.app";

/**
 * Identifies this app to sac-uto.ch honestly instead of posing as a browser, so SAC
 * can tell where the requests come from and how to reach us (the public site has the
 * contact details), e.g. to allow-list or rate-limit us. No personal data.
 */
export const SAC_USER_AGENT = `UtoTouren/${packageJson.version} (+${APP_URL})`;

/**
 * HTTP headers for requests to sac-uto.ch.
 *
 * Accept: Prefers HTML, then XHTML, then XML (q=0.9), then any type (q=0.8)
 * Accept-Language: Prefers Swiss German (de-CH), then German (q=0.9), then English (q=0.8)
 */
export const SAC_FETCH_HEADERS = {
  "User-Agent": SAC_USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "de-CH,de;q=0.9,en;q=0.8",
} satisfies Record<string, string>;
