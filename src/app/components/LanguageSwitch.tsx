"use client";

import { useMessages } from "./LocaleProvider";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

/**
 * Link to the same page in the other language, in the header band: "English" on German
 * pages, "Deutsch" on English ones. The name is in that language and marked with its
 * lang, so screen readers pronounce it right; the visible text is the accessible name. Keeps the current filters: the
 * query string isn't known on the server, so it is added on click. Each language has its
 * own root layout, so the router loads the other language's page in full.
 */
export function LanguageSwitch({ href }: { href: string }) {
  const { languageSwitch } = useMessages();
  const router = useRouter();
  const keepFilters = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    router.push(`${href}${window.location.search}${window.location.hash}`);
  };
  return (
    <a
      href={href}
      hrefLang={languageSwitch.lang}
      lang={languageSwitch.lang}
      onClick={keepFilters}
      className="inline-flex min-h-6 items-center rounded px-2 py-1 text-sm font-semibold text-white/90 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      {languageSwitch.name}
    </a>
  );
}
