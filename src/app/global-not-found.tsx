import { RootDocument } from "@/app/components/RootDocument";
import { NotFoundView } from "@/app/views/NotFoundView";
import { getMessages } from "@/lib/i18n";
import type { Metadata } from "next";

// URLs that match no route at all. With a root layout per language there is no single
// layout to render a 404 in, so this page brings its own document: German, the site's
// default language, with the English text below (unknown /en URLs get the English page).
export const metadata: Metadata = { title: getMessages("de").notFound.title };

export default function GlobalNotFound() {
  return (
    <RootDocument locale="de">
      <NotFoundView locale="de" alsoInEnglish />
    </RootDocument>
  );
}
