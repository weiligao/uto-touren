import { notFound } from "next/navigation";

// Unknown URLs under /en: show the English 404 page (en/not-found.tsx) rather than the
// global one, which is German first.
export default function UnknownEnglishPage() {
  notFound();
}
