"use client";

import { BrandHeader } from "@/app/components/BrandHeader";
import { getMessages, localePath, otherLocale, type Locale } from "@/lib/i18n";
import Link from "next/link";
import { primaryButton, secondaryButton } from "@/app/components/styles";

/**
 * Shown when a page fails to render, in one language: what happened, a retry, and the way
 * home. The error's details stay in the server log.
 */
export function ErrorView({ locale, retry }: { locale: Locale; retry: () => void }) {
  const m = getMessages(locale);
  return (
    <div className="flex-1">
      <BrandHeader locale={locale} languageHref={localePath(otherLocale(locale), "/")} />
      <main id="main-content" className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-rock-900 mb-2">{m.serverError.title}</h1>
        <p className="text-rock-700">{m.serverError.text}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={retry} className={primaryButton}>
            {m.serverError.retry}
          </button>
          <Link href={localePath(locale, "/")} className={secondaryButton}>
            {m.notFound.home}
          </Link>
        </div>
      </main>
    </div>
  );
}
