import { localeOfPath, localePath } from "@/lib/i18n";
import { safeNextPath } from "@/lib/next-path";
import { decodeFlow, GOOGLE_COOKIE, googleSub, signInWithGoogle } from "@/server/auth/google";
import { clearCookie, guardAuthRequest, withSession } from "@/server/auth/http";
import { getSessionUser } from "@/server/auth/session";
import { NextResponse, type NextRequest } from "next/server";

/**
 * GET /api/auth/google/callback?code=…&state=…
 *
 * Google sends the browser back here. Signs in (creating an account the first time),
 * or links Google when already signed in, then returns to the page the flow started
 * from. Failures go to the sign-in page with `?error=google`, or `?error=google_in_use`
 * when the Google account already belongs to another account.
 *
 * @success 302 - To the `next` path of the flow
 * @error 302 - To /login?error=…
 * @error 429 - Rate limit exceeded
 */
export async function GET(request: NextRequest) {
  const blocked = await guardAuthRequest(request, { sameOrigin: false });
  if (blocked) {
    return blocked;
  }
  const flow = decodeFlow(request.cookies.get(GOOGLE_COOKIE)?.value);
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const redirect = (path: string) => {
    const response = NextResponse.redirect(new URL(path, request.url));
    response.headers.set("Cache-Control", "no-store");
    return clearCookie(response, GOOGLE_COOKIE);
  };
  const loginPath = (error: string) => `${localePath(localeOfPath(flow?.next ?? "/"), "/login")}?error=${error}`;

  // No code means the visitor canceled at Google (`error=access_denied`) or something failed there.
  if (!flow || !code || params.get("state") !== flow.state) {
    return redirect(loginPath("google"));
  }
  const sub = await googleSub(request, code, flow.verifier).catch(() => null);
  if (!sub) {
    return redirect(loginPath("google"));
  }
  const signedInUser = await getSessionUser(request);
  const result = await signInWithGoogle(sub, signedInUser);
  if ("error" in result) {
    return redirect(loginPath("google_in_use"));
  }
  // `next` was checked when the flow started, and only this browser can set the HttpOnly
  // `__Host-` cookie; it is checked again here anyway, where the redirect happens.
  const response = redirect(safeNextPath(flow.next));
  return signedInUser ? response : withSession(response, result.userId);
}
