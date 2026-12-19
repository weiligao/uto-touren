import { describe, expect, it } from "vitest";
import { safeNextPath } from "./next-path";

describe("safeNextPath", () => {
  it("keeps paths on this site, with their query", () => {
    expect(safeNextPath("/en/account")).toBe("/en/account");
    expect(safeNextPath("/?favorites=1&types=Sk")).toBe("/?favorites=1&types=Sk");
  });

  it("falls back for anything that could lead to another site", () => {
    for (const value of ["//evil.test", "/\\evil.test", "https://evil.test/", "javascript:alert(1)", "account", ""]) {
      expect(safeNextPath(value)).toBe("/");
    }
  });

  it("falls back when there is no value", () => {
    expect(safeNextPath(null, "/en")).toBe("/en");
    expect(safeNextPath(undefined)).toBe("/");
  });
});
