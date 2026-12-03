import { getMessages, localePath, type Locale } from "@/lib/i18n";
import Link from "next/link";
import type { ReactNode } from "react";
import { LanguageSwitch } from "./LanguageSwitch";
import { LogoMark } from "./LogoMark";
import { TopoLines } from "./TopoLines";

/**
 * Dark map-ink band at the top of every page, with contour lines fading in on the
 * right. Text on it uses white and rock-300, both well above AA contrast on rock-900.
 * `compact` is the slim variant for pages whose title sits below the band.
 * `languageHref` is this page in the other language, for the switch at the top right.
 */
export function BrandHeader({
  children,
  languageHref,
  compact = false,
}: {
  children: ReactNode;
  languageHref: string;
  compact?: boolean;
}) {
  return (
    <header className="relative isolate overflow-hidden bg-ink text-white">
      <TopoLines className="absolute inset-y-0 right-0 -z-10 h-full w-full sm:w-3/5 [mask-image:linear-gradient(to_right,transparent,black_45%)] opacity-40 sm:opacity-100" />
      <div className={`max-w-7xl mx-auto px-4 flex items-start gap-4 ${compact ? "py-3" : "py-4 sm:py-5"}`}>
        <div className="min-w-0 flex-1">{children}</div>
        <LanguageSwitch href={languageHref} />
      </div>
    </header>
  );
}

/**
 * Logo and name as a link to the home page, for the band on every page but home.
 * The accessible name starts with the visible text (WCAG 2.5.3) and says where it leads.
 */
export function HomeLink({ locale, size = "sm" }: { locale: Locale; size?: "sm" | "md" }) {
  const m = getMessages(locale);
  return (
    <Link
      href={localePath(locale, "/")}
      aria-label={m.header.homeLinkLabel}
      className={`inline-flex items-center font-bold tracking-tight text-white hover:underline underline-offset-4 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
        size === "md" ? "gap-2.5 text-xl" : "gap-2 text-sm"
      }`}
    >
      <LogoMark className={size === "md" ? "h-6 w-7" : "h-4 w-5"} />
      UtoTouren
    </Link>
  );
}
