/**
 * The languages of the UI. German is the default and lives at the site root ("/…");
 * English lives under "/en/…". Slugs and query strings are the same in both.
 */
export type Locale = "de" | "en";
export const DEFAULT_LOCALE: Locale = "de";

const EN_PREFIX = "/en";

/** The language the switch leads to. */
export function otherLocale(locale: Locale): Locale {
  return locale === "de" ? "en" : "de";
}

/**
 * A site path ("/", "/touren/skitouren", "/?types=Sk") in the given language:
 * unchanged for German, prefixed with "/en" for English ("/en", "/en?types=Sk").
 */
export function localePath(locale: Locale, path: string): string {
  if (locale === DEFAULT_LOCALE) {
    return path;
  }
  if (path === "/") {
    return EN_PREFIX;
  }
  return path.startsWith("/?") ? `${EN_PREFIX}${path.slice(1)}` : `${EN_PREFIX}${path}`;
}
