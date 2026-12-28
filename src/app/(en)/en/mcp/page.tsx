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
              The{" "}
              <ExternalLink href="https://modelcontextprotocol.io" locale="en">
                Model Context Protocol (MCP)
              </ExternalLink>{" "}
              is an open standard that lets AI assistants use outside data. Through UtoTouren&apos;s MCP interface, an
              assistant can query the same tour data you see on this website, for example: “Which high alpine tours up
              to ZS with free places are there in July?” or “How often has Piz Palü been offered since 2015?”
            </p>
            <p className="mt-2">The interface is public and needs no sign-in.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Setup</h2>
            <p>Add this server URL to your AI assistant as a custom connector:</p>
            <CodeBlock label="Server URL" className="mt-2">
              {MCP_URL}
            </CodeBlock>
            <p className="mt-2">
              Depending on the assistant, this is called a “connector”, “plugin” or “app”. The official help pages
              explain the steps:
            </p>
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
            <p>
              Clients that support “Streamable HTTP” connect to the server URL directly. Clients that only support local
              (stdio) servers can use <code className={inlineCodeClass}>mcp-remote</code>:
            </p>
            <CodeBlock label="Configuration for mcp-remote" className="mt-2">
              {MCP_REMOTE_CONFIG}
            </CodeBlock>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Available tools</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <code className={inlineCodeClass}>search_tours</code> – search tours by date, tour type, difficulty
                (also as a range, e.g. WS to ZS), group, status, duration, weekdays, title or tour leader. Without a
                date, only upcoming tours are returned.
              </li>
              <li>
                <code className={inlineCodeClass}>get_tour_details</code> – a tour&apos;s route, equipment, travel,
                accommodation, costs and registration start.
              </li>
              <li>
                <code className={inlineCodeClass}>get_reference_data</code> – the valid tour types, groups, statuses and
                difficulty scales.
              </li>
            </ul>
            <p className="mt-2">
              The tour data comes from SAC Section Uto in German: titles, labels and details are in German, and AI
              assistants translate them as needed.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Notes and limits</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                The data comes from{" "}
                <ExternalLink href="https://www.sac-uto.ch" locale="en">
                  sac-uto.ch
                </ExternalLink>{" "}
                and is updated daily. The information on sac-uto.ch always applies, and registration happens only there.
              </li>
              <li>
                Each client can make {RATE_LIMITS.mcp} requests per minute, at most {RATE_LIMITS.mcpDetails} of them for
                tour details.
              </li>
              <li>Search results come in pages (at most 100 tours per request).</li>
              <li>
                What you ask goes first to your assistant&apos;s provider. How UtoTouren handles the requests the
                assistant sends is explained in the{" "}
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
