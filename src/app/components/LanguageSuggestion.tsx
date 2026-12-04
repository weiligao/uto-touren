"use client";

import { getMessages, otherLocale, type Locale } from "@/lib/i18n";
import { LANGUAGE_SUGGESTION_KEY, preferredSiteLanguage } from "@/lib/i18n/browser-language";
import { rememberLanguageChoice, useSwitchLanguage } from "./LanguageSwitch";
import { useLocale } from "./LocaleProvider";
import { useEffect, useRef, useSyncExternalStore } from "react";

// The browser's preferred site language, or null once the visitor has dismissed the bar
// (or used the language switch). Read from the browser only; the server renders
// nothing, and listeners re-check after a dismissal.
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function dismissedBefore(): boolean {
  try {
    return localStorage.getItem(LANGUAGE_SUGGESTION_KEY) !== null;
  } catch {
    return false;
  }
}
const getSnapshot = (): Locale | null => (dismissedBefore() ? null : preferredSiteLanguage(navigator.languages));
const getServerSnapshot = (): Locale | null => null;

/**
 * A small bar at the bottom of a page that exists in both languages, offering the other
 * version to visitors whose browser prefers that language: the English page on German
 * pages, the German page on English ones. A suggestion, not a redirect: every page stays
 * reachable and search engines see no difference. Pinned to the bottom so appearing
 * after load doesn't shift the page; while it shows, the page keeps scroll space below
 * focused elements so the bar never hides them (WCAG 2.4.11). Written in the suggested
 * language, since it is meant for its readers. `href` is the page in the other language.
 */
export function LanguageSuggestion({ href }: { href: string }) {
  const locale = useLocale();
  const preferred = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const other = otherLocale(locale);
  const show = preferred === other;
  const switchLanguage = useSwitchLanguage(href);
  const barRef = useRef<HTMLDivElement>(null);
  const t = getMessages(other).languageSuggestion;

  useEffect(() => {
    const bar = barRef.current;
    if (!show || !bar) {
      return;
    }
    const root = document.documentElement;
    const reserveSpace = () => {
      root.style.scrollPaddingBottom = `${bar.offsetHeight + 24}px`;
    };
    reserveSpace();
    // The bar wraps, so its height changes with the width (e.g. a phone rotating).
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(reserveSpace);
    observer?.observe(bar);
    return () => {
      observer?.disconnect();
      root.style.scrollPaddingBottom = "";
    };
  }, [show]);

  if (!show) {
    return null;
  }

  const dismiss = () => {
    rememberLanguageChoice();
    listeners.forEach((listener) => listener());
    // The bar (and the focused button) disappears: continue at the main content, which
    // follows the bar in the page, instead of losing focus to the top (WCAG 2.4.3).
    // Not normally focusable, so it gets tabindex -1, no outline, and no scroll jump.
    const main = document.getElementById("main-content");
    if (main) {
      if (!main.hasAttribute("tabindex")) {
        main.setAttribute("tabindex", "-1");
        main.style.outline = "none";
      }
      main.focus({ preventScroll: true });
    }
  };

  return (
    <div
      ref={barRef}
      role="region"
      aria-label={t.label}
      lang={other}
      className="fixed inset-x-4 bottom-4 z-50 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-rock-200 bg-surface px-4 py-3 text-sm text-rock-800 shadow-lg sm:inset-x-auto sm:left-4 sm:max-w-[calc(100vw-2rem)]"
    >
      <p className="flex-1 min-w-[12rem]">{t.text}</p>
      <div className="flex items-center gap-2">
        <a
          href={href}
          hrefLang={other}
          onClick={switchLanguage}
          className="rounded-md bg-accent px-3 py-1.5 font-medium text-white hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glacier-600"
        >
          {t.switch}
        </a>
        <button
          type="button"
          onClick={dismiss}
          className="rounded-md px-3 py-1.5 font-medium text-rock-700 hover:bg-rock-100 cursor-pointer"
        >
          {t.dismiss}
        </button>
      </div>
    </div>
  );
}
