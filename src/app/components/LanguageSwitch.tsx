"use client";

import { LANGUAGE_SUGGESTION_KEY } from "@/lib/i18n/browser-language";
import { useMessages } from "./LocaleProvider";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

/** Set when the choice couldn't be stored (e.g. blocked storage): it then holds until the page is reloaded. */
let chosenUnstored = false;

/**
 * Remember that the visitor knows the language switch, so the "also in English" bar
 * isn't offered again.
 */
export function rememberLanguageChoice() {
  try {
    localStorage.setItem(LANGUAGE_SUGGESTION_KEY, "dismissed");
  } catch {
    chosenUnstored = true;
  }
}

export function hasChosenLanguage(): boolean {
  if (chosenUnstored) {
    return true;
  }
  try {
    return localStorage.getItem(LANGUAGE_SUGGESTION_KEY) !== null;
  } catch {
    return false;
  }
}

/**
 * Click handler for links to the other language: keeps the current filters (the query
 * string isn't known on the server, so it is added on click) and remembers the choice.
 * Each language has its own root layout, so the router loads the page in full.
 * Modified clicks (new tab, etc.) are left to the browser, with the filters in the link.
 */
export function useSwitchLanguage(href: string) {
  const router = useRouter();
  return (e: MouseEvent<HTMLAnchorElement>) => {
    const target = `${href}${window.location.search}${window.location.hash}`;
    e.currentTarget.href = target;
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    rememberLanguageChoice();
    router.push(target);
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
