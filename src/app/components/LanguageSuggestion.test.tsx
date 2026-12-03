// @vitest-environment jsdom
import { LANGUAGE_SUGGESTION_KEY } from "@/lib/i18n/browser-language";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LanguageSuggestion } from "./LanguageSuggestion";
import { LocaleProvider } from "./LocaleProvider";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

function browserLanguages(languages: string[]) {
  vi.spyOn(navigator, "languages", "get").mockReturnValue(languages);
}

function renderOn(locale: "de" | "en") {
  return render(
    <LocaleProvider locale={locale}>
      <LanguageSuggestion href="/en/touren/skitouren" />
    </LocaleProvider>,
  );
}

const bar = () => screen.queryByRole("region", { name: "Language" });

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
  push.mockReset();
  document.documentElement.style.scrollPaddingBottom = "";
});

describe("LanguageSuggestion", () => {
  it("offers the English page, in English, when the browser prefers English", () => {
    browserLanguages(["en-US", "de"]);
    renderOn("de");

    expect(bar()?.getAttribute("lang")).toBe("en");
    expect(screen.getByText("This page is also available in English.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Show in English" }).getAttribute("href")).toBe("/en/touren/skitouren");
  });

  it("stays hidden for a browser that prefers German, and on English pages", () => {
    browserLanguages(["de-CH", "en"]);
    renderOn("de");
    expect(bar()).toBeNull();
    cleanup();

    browserLanguages(["en-US"]);
    renderOn("en");
    expect(bar()).toBeNull();
  });

  it("hides on dismissal and remembers it", async () => {
    const user = userEvent.setup();
    browserLanguages(["en-US"]);
    renderOn("de");

    await user.click(screen.getByRole("button", { name: "Don't show again" }));
    expect(bar()).toBeNull();
    expect(localStorage.getItem(LANGUAGE_SUGGESTION_KEY)).toBe("dismissed");

    cleanup();
    renderOn("de");
    expect(bar()).toBeNull();
  });

  it("remembers the choice when the visitor switches through it, keeping the filters", async () => {
    const user = userEvent.setup();
    browserLanguages(["en-US"]);
    window.history.replaceState(null, "", "/touren/skitouren?statuses=open");
    renderOn("de");

    await user.click(screen.getByRole("link", { name: "Show in English" }));
    expect(push).toHaveBeenCalledWith("/en/touren/skitouren?statuses=open");
    expect(localStorage.getItem(LANGUAGE_SUGGESTION_KEY)).toBe("dismissed");
  });

  it("keeps scroll space below focused elements while it shows", () => {
    browserLanguages(["en-US"]);
    renderOn("de");
    expect(document.documentElement.style.scrollPaddingBottom).toMatch(/px$/);
    cleanup();
    expect(document.documentElement.style.scrollPaddingBottom).toBe("");
  });
});
