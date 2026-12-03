"use client";

import { LANGUAGE_SUGGESTION_KEY } from "@/lib/i18n/browser-language";
import { useMessages } from "./LocaleProvider";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

/**
 * Remember that the visitor knows the language switch, so the "also in English" bar
 * isn't offered again. Storage errors (e.g. blocked storage) just mean it may be.
 */
export function rememberLanguageChoice() {
  try {
    localStorage.setItem(LANGUAGE_SUGGESTION_KEY, "dismissed");
  } catch {
    // Not remembered; the bar may show again.
  }
}

/**
 * Click handler for links to the other language: keeps the current filters (the query
 * string isn't known on the server, so it is added on click) and remembers the choice.
 * Each language has its own root layout, so the router loads the page in full.
 * Modified clicks (new tab, etc.) are left to the browser.
 */
export function useSwitchLanguage(href: string) {
  const router = useRouter();
  return (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    rememberLanguageChoice();
    router.push(`${href}${window.location.search}${window.location.hash}`);
  };
}

/**
 * Link to the same page in the other language, in the header band: "English" on German
 * pages, "Deutsch" on English ones. The name is in that language and marked with its
 * lang, so screen readers pronounce it right; the visible text is the accessible name.
 */
export function LanguageSwitch({ href }: { href: string }) {
  const { languageSwitch } = useMessages();
  const switchLanguage = useSwitchLanguage(href);
  return (
    <a
      href={href}
      hrefLang={languageSwitch.lang}
      lang={languageSwitch.lang}
      onClick={switchLanguage}
      className="inline-flex min-h-6 items-center rounded px-2 py-1 text-sm font-semibold text-white/90 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      {languageSwitch.name}
    </a>
  );
}
