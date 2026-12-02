import { getMessages, type Locale } from "@/lib/i18n";
import Link from "next/link";

/**
 * "Zurück zu UtoTouren", with a left arrow, above the title of pages without tours
 * (privacy, legal, MCP), where the logo link in the header band alone isn't an obvious
 * way back. The arrow is drawn like the app's other icons (SVG, round 2-unit strokes)
 * and nudges left on hover or keyboard focus.
 */
export function BackToHomeLink({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  return (
    <Link
      href="/"
      className="group mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-glacier-600 underline-offset-4 hover:underline"
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-0.5 group-focus-visible:-translate-x-0.5"
      >
        <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5M11 18l-6-6 6-6" />
      </svg>
      {m.header.backToHome}
    </Link>
  );
}
