"use client";

import { getMessages } from "@/lib/i18n";
import { LANGUAGE_SUGGESTION_KEY, prefersEnglish } from "@/lib/i18n/browser-language";
import { rememberLanguageChoice, useSwitchLanguage } from "./LanguageSwitch";
import { useLocale } from "./LocaleProvider";
import { useEffect, useRef, useSyncExternalStore } from "react";

// Whether the bar should show: on a German page, for a browser that prefers English,
// unless dismissed before (or the visitor used the language switch). Read from the
// browser only; the server renders nothing, and listeners re-check after a dismissal.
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
const getSnapshot = () => !dismissedBefore() && prefersEnglish(navigator.languages);
const getServerSnapshot = () => false;

/**
 * A small bar at the bottom of German pages that have an English version, offering it
 * to visitors whose browser prefers English. A suggestion, not a redirect: the German
 * page stays reachable and search engines see no difference. Pinned to the bottom so
 * appearing after load doesn't shift the page; while it shows, the page keeps scroll
 * space below focused elements so the bar never hides them (WCAG 2.4.11). In English,
 * whatever the page's language, since it is meant for English readers.
 */
export function LanguageSuggestion({ href }: { href: string }) {
  const locale = useLocale();
  const offer = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const show = locale === "de" && offer;
  const switchLanguage = useSwitchLanguage(href);
  const barRef = useRef<HTMLDivElement>(null);
  const t = getMessages("en").languageSuggestion;

  useEffect(() => {
    const bar = barRef.current;
    if (!show || !bar) {
      return;
    }
    const root = document.documentElement;
    root.style.scrollPaddingBottom = `${bar.offsetHeight + 24}px`;
    return () => {
      root.style.scrollPaddingBottom = "";
    };
  }, [show]);

  if (!show) {
    return null;
  }

  const dismiss = () => {
    rememberLanguageChoice();
    listeners.forEach((listener) => listener());
  };

  return (
    <div
      ref={barRef}
      role="region"
      aria-label={t.label}
      lang="en"
      className="fixed inset-x-4 bottom-4 z-50 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-rock-200 bg-surface px-4 py-3 text-sm text-rock-800 shadow-lg sm:inset-x-auto sm:left-4 sm:max-w-md"
    >
      <p className="flex-1 min-w-[12rem]">{t.text}</p>
      <div className="flex items-center gap-2">
        <a
          href={href}
          hrefLang="en"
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
