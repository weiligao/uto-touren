import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  decodeFlow: vi.fn(),
  googleSub: vi.fn(),
  signInWithGoogle: vi.fn(),
  getSessionUser: vi.fn(),
}));

vi.mock("@/server/auth/google", () => ({
  GOOGLE_COOKIE: "__Host-google",
  decodeFlow: mocks.decodeFlow,
  googleSub: mocks.googleSub,
  signInWithGoogle: mocks.signInWithGoogle,
}));
vi.mock("@/server/auth/session", () => ({ getSessionUser: mocks.getSessionUser }));
vi.mock("@/server/auth/http", async (importOriginal) => ({
  ...(await importOriginal<typeof HttpModule>()),
  guardAuthRequest: vi.fn().mockResolvedValue(null),
}));

import type * as HttpModule from "@/server/auth/http";
import { GET } from "./route";

const callback = () => GET(new NextRequest("https://uto.test/api/auth/google/callback?code=c&state=s"));

beforeEach(() => {
  mocks.googleSub.mockReset().mockResolvedValue("123");
  mocks.signInWithGoogle.mockReset().mockResolvedValue({ userId: "user1" });
  // Signed in already: links Google, so no session is started.
  mocks.getSessionUser.mockReset().mockResolvedValue("user1");
});

describe("GET /api/auth/google/callback", () => {
  it("returns to the page the flow started from", async () => {
    mocks.decodeFlow.mockReturnValue({ state: "s", verifier: "v", next: "/en/account" });
    const res = await callback();
    expect(res.status).toBe(307);
    expect(res.headers.get("Location")).toBe("https://uto.test/en/account");
  });

  it("stays on this site, even if the cookie says otherwise", async () => {
    mocks.decodeFlow.mockReturnValue({ state: "s", verifier: "v", next: "//evil.test" });
    const res = await callback();
    expect(res.headers.get("Location")).toBe("https://uto.test/");
  });
});
