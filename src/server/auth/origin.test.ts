import { describe, expect, it } from "vitest";
import { isSameOrigin, siteOrigin } from "./origin";

const post = (origin?: string) =>
  new Request("https://uto.test/api/auth/logout", { method: "POST", headers: origin ? { origin } : {} });

describe("isSameOrigin", () => {
  it("accepts requests from this site's pages", () => {
    expect(siteOrigin(post())).toBe("https://uto.test");
    expect(isSameOrigin(post("https://uto.test"))).toBe(true);
  });

  it("refuses other sites and requests without an Origin", () => {
    expect(isSameOrigin(post("https://evil.test"))).toBe(false);
    expect(isSameOrigin(post("http://uto.test"))).toBe(false);
    expect(isSameOrigin(post())).toBe(false);
  });
});
