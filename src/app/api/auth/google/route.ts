import { clearCookie, guardAuthRequest } from "@/server/auth/http";
import { encodeFlow, GOOGLE_COOKIE, GOOGLE_COOKIE_MAX_AGE_SECONDS, startGoogle } from "@/server/auth/google";
import { safeNextPath } from "@/lib/next-path";
import { NextResponse, type NextRequest } from "next/server";

/**
 * GET /api/auth/google?next=/path
 *
 * Sends the browser to Google to sign in (or to link Google to the signed-in account).
 * A plain link, so no Origin check; the rate limit applies.
 *
 * @success 302 - To accounts.google.com
 * @error 429 - Rate limit exceeded
 */
export async function GET(request: NextRequest) {
  const blocked = await guardAuthRequest(request, { sameOrigin: false });
  if (blocked) {
    return blocked;
  }
  const { url, flow } = startGoogle(request, safeNextPath(request.nextUrl.searchParams.get("next")));
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "no-store");
  clearCookie(response, GOOGLE_COOKIE);
  response.cookies.set({
    name: GOOGLE_COOKIE,
    value: encodeFlow(flow),
    httpOnly: true,
    secure: true,
    // Lax, not Strict: the callback is a navigation coming back from Google.
    sameSite: "lax",
    path: "/",
    maxAge: GOOGLE_COOKIE_MAX_AGE_SECONDS,
  });
  return response;
}
