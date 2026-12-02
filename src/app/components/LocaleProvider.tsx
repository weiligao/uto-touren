"use client";

import { DEFAULT_LOCALE, getMessages, type Locale, type Messages } from "@/lib/i18n";
import { createContext, useContext, type ReactNode } from "react";

// Only the locale crosses from the server: messages include functions (plurals, counts),
// which can't be passed to client components. Each side looks up the same dictionary.
const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** The page's language, for the client components below it. Set by the root layout. */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/** The UI text in the page's language. */
export function useMessages(): Messages {
  return getMessages(useLocale());
}
