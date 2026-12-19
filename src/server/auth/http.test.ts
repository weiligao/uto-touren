import { beforeEach, describe, expect, it, vi } from "vitest";

const checkRateLimit = vi.hoisted(() => vi.fn());
vi.mock("@/server/rate-limit", () => ({ checkRateLimit }));
vi.mock("./session", () => ({ createSession: vi.fn(), sessionCookie: vi.fn() }));

import { NextResponse } from "next/server";
import { clearCookie, guardAuthRequest, removeResponse } from "./http";

const post = (origin: string) =>
  new Request("https://uto.test/api/auth/logout", { method: "POST", headers: { origin } });

beforeEach(() => {
  checkRateLimit.mockReset().mockResolvedValue({ ok: true });
});

describe("guardAuthRequest", () => {
  it("lets this site's requests through", async () => {
    await expect(guardAuthRequest(post("https://uto.test"))).resolves.toBeNull();
    expect(checkRateLimit).toHaveBeenCalledWith(expect.any(Request), ["auth"]);
  });

  it("refuses requests from other sites", async () => {
    expect((await guardAuthRequest(post("https://evil.test")))?.status).toBe(403);
  });

  it("skips the origin check for links, and rate limits them too", async () => {
    checkRateLimit.mockResolvedValue({ ok: false, retryAfterSeconds: 7 });
    const response = await guardAuthRequest(new Request("https://uto.test/api/auth/google"), { sameOrigin: false });
    expect(response?.status).toBe(429);
    expect(response?.headers.get("Retry-After")).toBe("7");
  });
});

describe("helpers", () => {
  it("clears a __Host- cookie with the attributes the prefix requires", () => {
    const header = clearCookie(NextResponse.json({}), "__Host-session").headers.get("set-cookie") ?? "";
    expect(header).toMatch(/__Host-session=;/);
    expect(header).toMatch(/Path=\//);
    expect(header).toMatch(/Secure/);
    expect(header).toMatch(/Max-Age=0/);
  });

  it("answers removing a sign-in method", () => {
    expect(removeResponse("removed").status).toBe(200);
    expect(removeResponse("last_method").status).toBe(409);
    expect(removeResponse("not_found").status).toBe(404);
  });
});
