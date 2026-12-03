import { NotFoundView } from "@/app/views/NotFoundView";
import { getMessages } from "@/lib/i18n";
import type { Metadata } from "next";

// For notFound() in German pages, e.g. an unknown tour type slug.
export const metadata: Metadata = { title: getMessages("de").notFound.title };

export default function GermanNotFound() {
  return <NotFoundView locale="de" />;
}
