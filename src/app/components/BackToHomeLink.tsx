import Link from "next/link";

/**
 * "← Zurück zu UtoTouren" above the title of pages without tours (privacy, legal,
 * MCP), where the logo link in the header band alone isn't an obvious way back.
 */
export function BackToHomeLink() {
  return (
    <Link
      href="/"
      className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-glacier-600 underline-offset-4 hover:underline"
    >
      <span aria-hidden="true">←</span>
      Zurück zu UtoTouren
    </Link>
  );
}
