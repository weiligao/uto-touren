// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseThemeChoice, THEME_INIT_SCRIPT, THEME_STORAGE_KEY } from "./theme";

/** Runs the <head> script the way the browser would. */
function runInitScript() {
  new Function(THEME_INIT_SCRIPT)();
}

afterEach(() => {
  delete document.documentElement.dataset.theme;
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("parseThemeChoice", () => {
  it("accepts light and dark and treats anything else as the system setting", () => {
    expect(parseThemeChoice("light")).toBe("light");
    expect(parseThemeChoice("dark")).toBe("dark");
    for (const value of [null, undefined, "", "system", "Dark", "blue"]) {
      expect(parseThemeChoice(value)).toBe("system");
    }
  });
});

describe("THEME_INIT_SCRIPT", () => {
  it("applies a stored light or dark choice to <html>", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "dark");
    runInitScript();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("leaves the system setting alone when nothing valid is stored", () => {
    runInitScript();
    expect(document.documentElement.dataset.theme).toBeUndefined();
    localStorage.setItem(THEME_STORAGE_KEY, "<script>");
    runInitScript();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it("doesn't throw when storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(runInitScript).not.toThrow();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });
});
