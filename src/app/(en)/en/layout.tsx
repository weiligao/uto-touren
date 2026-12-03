import { RootDocument } from "@/app/components/RootDocument";
import { siteMetadata } from "@/app/seo";
import type { Metadata, Viewport } from "next";

// Root layout of the English site, at "/en". Switching between /en and the German
// site is a full page load, which is fine for a language switch.

export const viewport: Viewport = {
  themeColor: "#18211f",
};

export const metadata: Metadata = siteMetadata("en");

export default function EnglishRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootDocument locale="en">{children}</RootDocument>;
}
