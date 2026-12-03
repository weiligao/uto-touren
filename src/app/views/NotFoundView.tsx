import { BrandHeader, HomeLink } from "@/app/components/BrandHeader";
import { getMessages, localePath, otherLocale, type Locale } from "@/lib/i18n";
import Link from "next/link";

/**
 * The 404 page in one language. `alsoInEnglish` adds the English text below the German,
 * for the global 404 page, which can't tell which language the visitor was using.
 */
export function NotFoundView({ locale, alsoInEnglish = false }: { locale: Locale; alsoInEnglish?: boolean }) {
  const m = getMessages(locale);
  const en = getMessages("en");
  return (
    <div className="flex-1">
      <BrandHeader compact languageHref={localePath(otherLocale(locale), "/")}>
        <HomeLink locale={locale} size="md" />
      </BrandHeader>
      <main id="main-content" className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold text-rock-900 mb-2">{m.notFound.title}</h1>
        <p className="text-rock-700">{m.notFound.text}</p>
        {alsoInEnglish && (
          <p lang="en" className="mt-2 text-rock-700">
            {en.notFound.title}. {en.notFound.text}
          </p>
        )}
        <Link
          href={localePath(locale, "/")}
          className="mt-6 inline-block rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glacier-600"
        >
          {m.notFound.home}
        </Link>
      </main>
    </div>
  );
}
