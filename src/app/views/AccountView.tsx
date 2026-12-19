import { AccountPanel } from "@/app/components/AccountPanel";
import { BackToHomeLink } from "@/app/components/BackToHomeLink";
import { BrandHeader } from "@/app/components/BrandHeader";
import { getMessages, localePath, otherLocale, type Locale } from "@/lib/i18n";

/** The account page in one language. Its content loads in the browser. */
export function AccountView({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  return (
    <div className="flex-1">
      <BrandHeader locale={locale} languageHref={localePath(otherLocale(locale), "/account")} />
      <main id="main-content" className="max-w-xl mx-auto px-4 py-10">
        <BackToHomeLink locale={locale} />
        <h1 className="text-2xl font-bold text-rock-900 mb-6">{m.account.title}</h1>
        <AccountPanel />
      </main>
    </div>
  );
}
