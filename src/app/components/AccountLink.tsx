"use client";

import { useAccount } from "@/app/useAccount";
import { localePath } from "@/lib/i18n";
import Link from "next/link";
import { useLocale, useMessages } from "./LocaleProvider";

/**
 * "Anmelden" or "Konto" in the header band, once the browser knows whether it is
 * signed in; nothing while it doesn't, so the label doesn't flip on load.
 */
export function AccountLink() {
  const m = useMessages();
  const locale = useLocale();
  const account = useAccount();
  if (account.status === "loading") {
    return null;
  }
  const signedIn = account.status === "signedIn";
  return (
    <Link
      href={localePath(locale, signedIn ? "/account" : "/login")}
      className="inline-flex min-h-6 items-center rounded px-2 py-1 text-sm font-semibold text-white/90 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      {signedIn ? m.header.account : m.header.signIn}
    </Link>
  );
}
