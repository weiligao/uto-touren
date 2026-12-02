import { TOUR_TYPE_PAGES } from "@/lib/tour-type-pages";
import Link from "next/link";
import { ThemeSwitcher } from "./ThemeSwitcher";

export function Footer() {
  return (
    <footer className="border-t border-rock-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <nav aria-label="Tourenarten" className="mb-4 pb-4 border-b border-rock-100 text-sm text-rock-600">
          <ul className="flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1">
            {TOUR_TYPE_PAGES.map((page) => (
              <li key={page.slug}>
                <Link href={`/touren/${page.slug}`} className="hover:text-rock-700 hover:underline">
                  {page.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-rock-600">
          <div className="flex flex-wrap justify-center sm:justify-start gap-x-4 gap-y-1">
            <Link href="/privacy" className="hover:text-rock-700 hover:underline">
              Datenschutz
            </Link>
            <Link href="/legal" className="hover:text-rock-700 hover:underline">
              Impressum
            </Link>
            <Link href="/mcp" className="hover:text-rock-700 hover:underline">
              MCP-Schnittstelle
            </Link>
            <a
              href="https://github.com/weiligao/uto-touren"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-rock-700 hover:underline"
            >
              GitHub
              <span className="sr-only"> (öffnet neuen Tab)</span>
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
              Versionshinweise
              <span className="sr-only"> (öffnet neuen Tab)</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
