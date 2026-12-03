import { NotFoundView } from "@/app/views/NotFoundView";
import { getMessages } from "@/lib/i18n";
import type { Metadata } from "next";

// For notFound() in English pages, including unknown URLs under /en (see [...rest]).
export const metadata: Metadata = { title: getMessages("en").notFound.title };

export default function EnglishNotFound() {
  return <NotFoundView locale="en" />;
}
