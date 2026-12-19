import { BackToHomeLink } from "@/app/components/BackToHomeLink";
import { BrandHeader } from "@/app/components/BrandHeader";
import { LoginForm } from "@/app/components/LoginForm";
import { getMessages, localePath, otherLocale, type Locale } from "@/lib/i18n";
import { Suspense } from "react";

/** The sign-in page in one language. The form reads `?next=` and `?error=` in the browser. */
export function LoginView({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  return (
    <div className="flex-1">
      <BrandHeader locale={locale} languageHref={localePath(otherLocale(locale), "/login")} />
      <main id="main-content" className="max-w-xl mx-auto px-4 py-10">
        <BackToHomeLink locale={locale} />
        <h1 className="text-2xl font-bold text-rock-900 mb-2">{m.auth.title}</h1>
        <p className="text-rock-700 mb-8">{m.auth.intro}</p>
        <Suspense>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
