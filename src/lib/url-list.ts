/**
 * Encoding of multi-value filters (e.g. selected tour titles) into a single
 * comma-separated URL parameter, used for shareable filter links.
 *
 * Each value is percent-encoded before joining, so commas inside values survive
 * the round trip: "Piz Palü, Biancograt" stays one title instead of becoming two.
 * Links created before this encoding still decode the same way, because values
 * without percent sequences decode to themselves.
 */

/** Join values into one URL parameter value. */
export function encodeList(values: Iterable<string>): string {
  return Array.from(values, encodeURIComponent).join(",");
}

/** Split a URL parameter value produced by encodeList (or an older plain comma list). */
export function decodeList(param: string | null): string[] {
  if (!param) {
    return [];
  }
  return param
    .split(",")
    .map(safeDecode)
    .filter((v) => v.length > 0);
}

/** decodeURIComponent that leaves malformed input (e.g. a literal "%" in an old link) unchanged. */
function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
