import type { AnchorHTMLAttributes, ReactNode } from "react";
import { getMessages, type Locale } from "@/lib/i18n";

/** The default look: a link in running text. */
const TEXT_LINK = "text-glacier-600 underline underline-offset-2 hover:text-glacier-800";

/** The arrow out of a box that marks every link opening a new tab. */
function ExternalIcon() {
  return (
    <svg
      aria-hidden="true"
      className="inline h-3 w-3 ml-1 mb-0.5 shrink-0"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
      />
    </svg>
  );
}

/**
 * A link that opens in a new tab: the external-link icon after its content, and "opens in a
 * new tab" in the page's language for screen readers. Every such link goes through here
 * (ESLint forbids `target="_blank"` elsewhere), so they all look and sound the same.
 */
export function ExternalLink({
  href,
  locale,
  children,
  className = TEXT_LINK,
  ...rest
}: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "target" | "rel"> & {
  href: string;
  locale: Locale;
  children: ReactNode;
}) {
  return (
    <a
      {...rest}
      href={href}
      // eslint-disable-next-line no-restricted-syntax -- the one place that opens new tabs.
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {children}
      <span className="sr-only">{getMessages(locale).common.opensInNewTab}</span>
      {/* Word joiners on both sides, in a span that doesn't wrap: browsers may break a
          line after an inline SVG, which left the icon or the punctuation after the link
          ("GitHub-Repository." with the period alone) on a line of its own. */}
      <span className="whitespace-nowrap leading-none">
        {"\u2060"}
        <ExternalIcon />
        {"\u2060"}
      </span>
    </a>
  );
}
