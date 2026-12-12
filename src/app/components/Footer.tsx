import { getMessages, localePath, type Locale } from "@/lib/i18n";
import { TOUR_TYPE_PAGES, tourTypePath } from "@/lib/tour-type-pages";
import Link from "next/link";
import { ThemeSwitcher } from "./ThemeSwitcher";

/** Site footer. A server component: gets the page's locale from the root layout. */
export function Footer({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  // These pages exist in German only; on English pages the links say so.
  const germanOnlyHrefLang = locale === "de" ? undefined : "de";
  // Alphabetical in the page's language (the list itself is sorted by German name).
  const collator = new Intl.Collator(m.intlLocale);
  const tourTypes = TOUR_TYPE_PAGES.map((page) => ({
    slug: page.slug,
    href: tourTypePath(locale, page),
    name: m.data.tourTypePage(page.slug).name,
  })).sort((a, b) => collator.compare(a.name, b.name));
  return (
    <footer className="border-t border-rock-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <nav aria-label={m.footer.tourTypesNav} className="mb-4 pb-4 border-b border-rock-100 text-sm text-rock-600">
          <ul className="flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1">
            {tourTypes.map(({ slug, href, name }) => (
              <li key={slug}>
                <Link href={href} className="hover:text-rock-700 hover:underline">
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-rock-600">
          <div className="flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1">
            <Link href="/privacy" hrefLang={germanOnlyHrefLang} className="hover:text-rock-700 hover:underline">
              {m.footer.privacy}
            </Link>
            <Link href="/legal" hrefLang={germanOnlyHrefLang} className="hover:text-rock-700 hover:underline">
              {m.footer.legal}
            </Link>
            <Link href={localePath(locale, "/mcp")} className="hover:text-rock-700 hover:underline">
              {m.footer.mcp}
            </Link>
            <a
              href="https://github.com/weiligao/uto-touren"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-rock-700 hover:underline"
            >
              {m.footer.github}
              <span className="sr-only">{m.common.opensInNewTab}</span>
            </a>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-rock-500">
            <ThemeSwitcher />
            <span className="tabular-nums">{process.env.NEXT_PUBLIC_APP_VERSION}</span>
            <a
              href="https://github.com/weiligao/uto-touren/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-rock-700 hover:underline"
            >
              {m.footer.releaseNotes}
              <span className="sr-only">{m.common.opensInNewTab}</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
