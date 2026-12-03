import { RootDocument } from "@/app/components/RootDocument";
import { siteMetadata } from "@/app/seo";
import type { Metadata, Viewport } from "next";

// Root layout of the German site, at "/". The English site has its own root layout
// at app/(en)/en/layout.tsx; both render RootDocument.

export const viewport: Viewport = {
  themeColor: "#18211f",
};

export const metadata: Metadata = siteMetadata("de");

export default function GermanRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <RootDocument locale="de">{children}</RootDocument>;
}
