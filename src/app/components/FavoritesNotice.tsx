"use client";

import { localePath, type Messages } from "@/lib/i18n";
import Link from "next/link";
import { useEffect } from "react";
import { closeNotice, useNotice, type NoticeScope } from "./noticeStore";
import { useLocale, useMessages } from "./LocaleProvider";

/**
 * "Sign in to …": the words "Sign in" link to the sign-in page, which returns to the
 * current page. The sentence starts with the link in both languages.
 */
export function SignInPrompt({ text }: { text: Messages["favorites"]["signInToSee"] }) {
  const locale = useLocale();
  // Built on click, not on the server: the current URL with its filters.
  const next = typeof window === "undefined" ? "" : `${window.location.pathname}${window.location.search}`;
  return (
    <>
      <Link
        href={`${localePath(locale, "/login")}${next ? `?next=${encodeURIComponent(next)}` : ""}`}
        className="font-medium text-glacier-600 underline underline-offset-2 hover:text-glacier-800"
      >
        {text.link}
      </Link>
      {text.after}
    </>
  );
}

/**
 * The notice after a click on a star, in one scope: `page` is a bar at the bottom of
 * the viewport (in the root layout), `dialog` sits inside the tour dialog, which keeps
 * focus inside it. A live region, so screen readers read it out; it doesn't take focus.
 */
export function FavoritesNotice({ scope }: { scope: NoticeScope }) {
  const m = useMessages();
  const notice = useNotice();
  const shown = notice?.scope === scope ? notice : null;

  // A notice in the dialog goes with it.
  useEffect(() => (scope === "dialog" ? () => closeNotice("dialog") : undefined), [scope]);

  const placement = scope === "page" ? "fixed inset-x-4 bottom-4 z-40 mx-auto max-w-md shadow-lg" : "mt-3";
  return (
    <div role="status" className={shown ? placement : undefined}>
      {shown && (
        <div className="flex items-start gap-2 rounded-md border border-glacier-200 bg-glacier-50 px-3 py-2 text-sm text-glacier-900">
          <p className="flex-1 py-1">
            {shown.kind === "signIn" ? <SignInPrompt text={m.favorites.signInToSave} /> : m.favorites.saveFailed}
          </p>
          <button
            type="button"
            aria-label={m.favorites.closeNotice}
            onClick={() => closeNotice(scope)}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-glacier-900 hover:bg-glacier-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-glacier-500"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
