import { getMessages, localePath, type Locale } from "@/lib/i18n";
import Link from "next/link";
import { AccountLink } from "./AccountLink";
import { LanguageSwitch } from "./LanguageSwitch";
import { LogoMark } from "./LogoMark";
import { TopoLines } from "./TopoLines";

const BRAND_CLASS = "inline-flex items-center gap-3 text-[1.75rem] font-bold leading-none tracking-tight";

/**
 * Dark map-ink band at the top of every page, with contour lines fading in on the
 * right; on phones only in the empty bottom right corner, clear of the name. It looks the same on every page (logo, name, tagline), so it doesn't change
 * size when navigating; page titles go below it. On the home page the name is the h1,
 * elsewhere it links home. Text on it uses white and ink-muted, both above AA contrast.
 * `languageHref` is this page in the other language, for the switch at the top right,
 * next to the sign-in or account link.
 */
export function BrandHeader({
  locale,
  languageHref,
  isHome = false,
}: {
  locale: Locale;
  languageHref: string;
  isHome?: boolean;
}) {
  const m = getMessages(locale);
  return (
    <header className="relative isolate overflow-hidden bg-ink text-white">
      <TopoLines className="absolute inset-y-0 right-0 -z-10 h-full w-full sm:w-3/5 [mask-image:radial-gradient(ellipse_75%_60%_at_bottom_right,black_30%,transparent)] sm:[mask-image:linear-gradient(to_right,transparent,black_45%)] opacity-70 sm:opacity-100" />
      <div className="max-w-7xl mx-auto px-4 py-4 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          {isHome ? (
            <h1 className={BRAND_CLASS}>
              <LogoMark className="h-8 w-9" />
              UtoTouren
            </h1>
          ) : (
            // The accessible name starts with the visible text (WCAG 2.5.3) and says where it leads.
            <Link
              href={localePath(locale, "/")}
              aria-label={m.header.homeLinkLabel}
              className={`${BRAND_CLASS} text-white hover:underline underline-offset-4 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white`}
            >
              <LogoMark className="h-8 w-9" />
              UtoTouren
            </Link>
          )}
          {/* The blurred ink patch fades the contour lines out behind the links, wherever they are. */}
          <div className="relative -mr-2 ml-auto flex flex-wrap items-center justify-end gap-x-2 before:absolute before:-inset-x-6 before:-inset-y-3 before:-z-10 before:rounded-full before:bg-ink before:blur-md">
            <AccountLink />
            <LanguageSwitch href={languageHref} />
          </div>
        </div>
        <p className="mt-2 text-sm text-ink-muted max-w-[90ch]">{m.header.tagline}</p>
      </div>
    </header>
  );
}
