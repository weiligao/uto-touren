import { languageAlternates, pageMetadata } from "@/app/seo";
import { LoginView } from "@/app/views/LoginView";
import { getMessages } from "@/lib/i18n";

const m = getMessages("de");

export const metadata = pageMetadata({
  path: "/login",
  languages: languageAlternates("/login"),
  title: m.auth.title,
  description: m.auth.metaDescription,
  noindex: true,
});

export default function LoginPage() {
  return <LoginView locale="de" />;
}
