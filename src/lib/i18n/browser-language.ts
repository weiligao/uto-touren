/**
 * Whether a browser's preferred languages (navigator.languages, most preferred first)
 * favour English over German: the first entry that is German or English decides, so
 * ["fr", "en-US", "de"] does and ["de-CH", "en"] doesn't. Only read in the browser,
 * never stored or sent.
 */
export function prefersEnglish(languages: readonly string[]): boolean {
  for (const tag of languages) {
    const primary = tag.toLowerCase().split("-")[0];
    if (primary === "de") {
      return false;
    }
    if (primary === "en") {
      return true;
    }
  }
  return false;
}

/**
 * localStorage key: set once the visitor has dismissed the "also in English" bar or
 * used the language switch, so the bar isn't offered again. Its value is always
 * "dismissed"; nothing else is stored.
 */
export const LANGUAGE_SUGGESTION_KEY = "language-suggestion";
