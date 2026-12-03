import type { Locale } from "./locale";

/**
 * The site language a browser prefers, from its preferred languages
 * (navigator.languages, most preferred first): the first entry that is German or
 * English decides, so ["fr", "en-US", "de"] → "en" and ["de-CH", "en"] → "de". null if
 * it lists neither. Only read in the browser, never stored or sent.
 */
export function preferredSiteLanguage(languages: readonly string[]): Locale | null {
  for (const tag of languages) {
    const primary = tag.toLowerCase().split("-")[0];
    if (primary === "de" || primary === "en") {
      return primary;
    }
  }
  return null;
}

/**
 * localStorage key: set once the visitor has dismissed the "also in your language" bar
 * or used the language switch, so the bar isn't offered again, in either direction. Its
 * value is always "dismissed"; nothing else is stored.
 */
export const LANGUAGE_SUGGESTION_KEY = "language-suggestion";
