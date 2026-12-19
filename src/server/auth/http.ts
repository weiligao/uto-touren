import "server-only";
import { checkRateLimit, type RateLimitKind } from "@/server/rate-limit";
import { NextResponse } from "next/server";
import { isSameOrigin } from "./origin";
import { createSession, sessionCookie } from "./session";
import type { RemoveResult } from "./users";

const NO_STORE = { "Cache-Control": "no-store" };

export function json(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

/**
 * Checks for a request that signs in or changes an account: it must come from this
 * site's pages, and the client must be under the rate limit (`auth` unless another is
 * named). Returns the response to send instead, or null to go on.
 */
export async function guardAuthRequest(
  request: Request,
  { sameOrigin = true, limit: kind = "auth" }: { sameOrigin?: boolean; limit?: RateLimitKind } = {},
): Promise<NextResponse | null> {
  if (sameOrigin && !isSameOrigin(request)) {
    return json({ error: "Forbidden" }, 403);
  }
  const limit = await checkRateLimit(request, [kind]);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: { ...NO_STORE, "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }
  return null;
}

/** Sign the account in on this browser: start a session and set its cookie on the response. */
export async function withSession(response: NextResponse, userId: string): Promise<NextResponse> {
  response.cookies.set(sessionCookie(await createSession(userId)));
  return response;
}

/**
 * Remove a cookie. `__Host-` cookies are only replaced by a Secure cookie with Path=/,
 * so a plain `cookies.delete` would be ignored by the browser.
 */
export function clearCookie(response: NextResponse, name: string): NextResponse {
  response.cookies.set({ name, value: "", httpOnly: true, secure: true, path: "/", maxAge: 0 });
  return response;
}

/** The answer to removing a sign-in method. */
export function removeResponse(result: RemoveResult): NextResponse {
  if (result === "removed") {
    return json({ ok: true });
  }
  return result === "last_method" ? json({ error: "last_method" }, 409) : json({ error: "not_found" }, 404);
}
