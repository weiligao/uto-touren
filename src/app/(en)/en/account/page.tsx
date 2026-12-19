import { languageAlternates, pageMetadata } from "@/app/seo";
import { AccountView } from "@/app/views/AccountView";
import { getMessages } from "@/lib/i18n";

const m = getMessages("en");

export const metadata = pageMetadata({
  locale: "en",
  path: "/en/account",
  languages: languageAlternates("/account"),
  title: m.account.title,
  description: m.account.metaDescription,
  noindex: true,
});

export default function AccountPage() {
  return <AccountView locale="en" />;
}
