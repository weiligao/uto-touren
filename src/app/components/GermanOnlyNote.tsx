import { getMessages } from "@/lib/i18n";

/**
 * English note on pages that exist in German only (privacy policy, legal notice), for
 * visitors arriving from the English site. Marked lang="en" so screen readers switch.
 */
export function GermanOnlyNote() {
  const { germanOnly } = getMessages("en");
  return (
    <p lang="en" className="mb-6 rounded-md border border-rock-200 bg-surface px-3 py-2 text-sm text-rock-700">
      {germanOnly.note}
    </p>
  );
}
