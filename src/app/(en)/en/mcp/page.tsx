import { ExternalLink } from "@/app/components/ExternalLink";
import { BackToHomeLink } from "@/app/components/BackToHomeLink";
import { BrandHeader } from "@/app/components/BrandHeader";
import { languageAlternates, pageMetadata } from "@/app/seo";
import {
  ASSISTANT_HELP,
  CodeBlock,
  inlineCodeClass,
  linkClass,
  MCP_REMOTE_CONFIG,
  MCP_URL,
} from "@/app/views/McpParts";
import { RATE_LIMITS } from "@/lib/constants";
import { localePath } from "@/lib/i18n";
import Link from "next/link";

// The English MCP page. Same content as the German one (app/(de)/mcp/page.tsx); keep the
// two in step when either changes.

export const metadata = pageMetadata({
  locale: "en",
  path: "/en/mcp",
  languages: languageAlternates("/mcp"),
  title: "MCP interface",
  description: "Search the tours of SAC Section Uto with AI assistants through UtoTouren's public MCP interface.",
});

export default function EnglishMcpPage() {
  return (
    <div className="flex-1">
      <BrandHeader locale="en" languageHref={localePath("de", "/mcp")} />
      <main id="main-content" className="max-w-3xl mx-auto px-4 py-10">
        <BackToHomeLink locale="en" />
        <h1 className="text-2xl font-bold text-rock-900 mb-2">MCP interface for AI assistants</h1>
        <p className="text-sm text-rock-500 mb-8">
          Search the tours and courses of SAC Section Uto with AI assistants.
        </p>

        <div className="space-y-6 text-sm text-rock-700">
          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">What is this?</h2>
            <p>
              Through the{" "}
              <ExternalLink href="https://modelcontextprotocol.io" locale="en">
                Model Context Protocol (MCP)
              </ExternalLink>
              , an open standard, AI assistants use outside data. Through UtoTouren&apos;s MCP interface, an assistant
              searches the same tours as you do on this website, for example: “Which high alpine tours up to ZS with
              free places are there in July?” or “How often has Piz Palü been offered since 2015?”
            </p>
            <p className="mt-2">It is public, free of charge and needs no sign-in.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Setup</h2>
            <p>Add this address to your AI assistant as a custom connector (also “plugin” or “app”):</p>
            <CodeBlock label="Address of the interface" className="mt-2">
              {MCP_URL}
            </CodeBlock>
            <p className="mt-2">Instructions:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              {ASSISTANT_HELP.en.map(({ name, href }) => (
                <li key={name}>
                  <ExternalLink href={href} locale="en">
                    {name}
                  </ExternalLink>
                </li>
              ))}
            </ul>
            <h3 className="font-semibold text-rock-900 mt-4 mb-1">Other MCP clients</h3>
            <p className="mt-2">
              Clients with “Streamable HTTP” connect directly. Clients that only support local (stdio) servers need{" "}
              <code className={inlineCodeClass}>mcp-remote</code>:
            </p>
            <CodeBlock label="Configuration for mcp-remote" className="mt-2">
              {MCP_REMOTE_CONFIG}
            </CodeBlock>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">What the assistant can look up</h2>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                <strong>Search tours</strong> (<code className={inlineCodeClass}>search_tours</code>)<strong>:</strong>{" "}
                by date, tour type, difficulty (also as a range, e.g. WS to ZS), group, status, duration, weekdays,
                title or tour leader, at most 100 tours per page. Without a date, only upcoming tours.
              </li>
              <li>
                <strong>Look at a tour</strong> (<code className={inlineCodeClass}>get_tour_details</code>)
                <strong>:</strong> route, equipment, travel, accommodation, costs and registration start.
              </li>
              <li>
                <strong>Look up the choices</strong> (<code className={inlineCodeClass}>get_reference_data</code>)
                <strong>:</strong> tour types, groups, statuses and difficulty scales.
              </li>
            </ul>
            <p className="mt-2">The tour data is in German; assistants translate it as needed.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Good to know</h2>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                <strong>Source:</strong> The data comes from{" "}
                <ExternalLink href="https://www.sac-uto.ch" locale="en">
                  sac-uto.ch
                </ExternalLink>{" "}
                and is updated daily. What it says there applies; registration, too, happens only there.
              </li>
              <li>
                <strong>Limits:</strong> {RATE_LIMITS.mcp} requests per minute and client, at most{" "}
                {RATE_LIMITS.mcpDetails} of them for tour details.
              </li>
              <li>
                <strong>Privacy:</strong> What you ask goes first to your assistant&apos;s provider. What reaches
                UtoTouren is explained in the{" "}
                <Link href="/privacy" hrefLang="de" className={linkClass}>
                  privacy policy (in German)
                </Link>
                .
              </li>
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
