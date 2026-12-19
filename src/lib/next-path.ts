/**
 * Where to go after signing in: a path on this site from a `?next=` parameter, or the
 * fallback. Anything that could lead to another site (`//host`, `/\host`, a full URL)
 * gives the fallback, so the parameter can't be used to send people elsewhere.
 */
export function safeNextPath(value: string | null | undefined, fallback = "/"): string {
  if (!value?.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
