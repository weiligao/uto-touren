import { languageAlternates, pageMetadata } from "@/app/seo";
import { AccountView } from "@/app/views/AccountView";
import { getMessages } from "@/lib/i18n";

const m = getMessages("de");

export const metadata = pageMetadata({
  path: "/account",
  languages: languageAlternates("/account"),
  title: m.account.title,
  description: m.account.metaDescription,
  noindex: true,
});

export default function AccountPage() {
  return <AccountView locale="de" />;
}
