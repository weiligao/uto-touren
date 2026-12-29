import { ExternalLink } from "@/app/components/ExternalLink";
import { BackToHomeLink } from "@/app/components/BackToHomeLink";
import { BrandHeader } from "@/app/components/BrandHeader";
import { languageAlternates, pageMetadata } from "@/app/seo";
import { ASSISTANT_HELP, CodeBlock, inlineCodeClass, MCP_REMOTE_CONFIG, MCP_URL } from "@/app/views/McpParts";
import { RATE_LIMITS } from "@/lib/constants";
import { DEFAULT_LOCALE, localePath } from "@/lib/i18n";
import Link from "next/link";

export const metadata = pageMetadata({
  path: "/mcp",
  languages: languageAlternates("/mcp"),
  title: "MCP-Schnittstelle",
  description:
    "Touren der SAC-Sektion Uto mit KI-Assistenten über die öffentliche MCP-Schnittstelle von UtoTouren durchsuchen.",
});

export default function McpPage() {
  return (
    <div className="flex-1">
      <BrandHeader locale={DEFAULT_LOCALE} languageHref={localePath("en", "/mcp")} />
      <main id="main-content" className="max-w-3xl mx-auto px-4 py-10">
        <BackToHomeLink locale={DEFAULT_LOCALE} />
        <h1 className="text-2xl font-bold text-rock-900 mb-2">MCP-Schnittstelle für KI-Assistenten</h1>
        <p className="text-sm text-rock-500 mb-8">
          Touren und Kurse der SAC-Sektion Uto mit KI-Assistenten durchsuchen.
        </p>

        <div className="space-y-6 text-sm text-rock-700">
          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Was ist das?</h2>
            <p>
              Über das{" "}
              <ExternalLink href="https://modelcontextprotocol.io" locale="de">
                Model Context Protocol (MCP)
              </ExternalLink>
              , einen offenen Standard, greifen KI-Assistenten auf externe Daten zu. Über die MCP-Schnittstelle von
              UtoTouren sucht ein Assistent dieselben Touren wie du auf dieser Website, zum Beispiel: «Welche Hochtouren
              bis ZS mit freien Plätzen gibt es im Juli?» oder «Wie oft wurde der Piz Palü seit 2015 angeboten?»
            </p>
            <p className="mt-2">Sie ist öffentlich, kostenlos und braucht keine Anmeldung.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Einrichtung</h2>
            <p>Füge diese Adresse in deinem KI-Assistenten als eigenen Konnektor (auch «Plugin» oder «App») hinzu:</p>
            <CodeBlock label="Adresse der Schnittstelle" className="mt-2">
              {MCP_URL}
            </CodeBlock>
            <p className="mt-2">Anleitungen:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              {ASSISTANT_HELP.de.map(({ name, href }) => (
                <li key={name}>
                  <ExternalLink href={href} locale="de">
                    {name}
                  </ExternalLink>
                </li>
              ))}
            </ul>
            <h3 className="font-semibold text-rock-900 mt-4 mb-1">Andere MCP-Clients</h3>
            <p className="mt-2">
              Clients mit «Streamable HTTP» verbinden sich direkt. Clients nur für lokale Server (stdio) brauchen{" "}
              <code className={inlineCodeClass}>mcp-remote</code>:
            </p>
            <CodeBlock label="Konfiguration für mcp-remote" className="mt-2">
              {MCP_REMOTE_CONFIG}
            </CodeBlock>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Was der Assistent abfragen kann</h2>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                <strong>Touren suchen</strong> (<code className={inlineCodeClass}>search_tours</code>)<strong>:</strong>{" "}
                nach Datum, Tourenart, Schwierigkeit (auch als Bereich, z. B. WS bis ZS), Gruppe, Status, Dauer,
                Wochentagen, Titel oder Tourenleitung, höchstens 100 Touren pro Seite. Ohne Datum nur kommende Touren.
              </li>
              <li>
                <strong>Eine Tour ansehen</strong> (<code className={inlineCodeClass}>get_tour_details</code>)
                <strong>:</strong> Route, Ausrüstung, Reiseroute, Unterkunft, Kosten und Anmeldebeginn.
              </li>
              <li>
                <strong>Auswahl nachschlagen</strong> (<code className={inlineCodeClass}>get_reference_data</code>)
                <strong>:</strong> Tourenarten, Gruppen, Status und Schwierigkeitsskalen.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Gut zu wissen</h2>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                <strong>Quelle:</strong> Die Daten stammen von{" "}
                <ExternalLink href="https://www.sac-uto.ch" locale="de">
                  sac-uto.ch
                </ExternalLink>{" "}
                und werden täglich aktualisiert. Massgebend sind die Angaben dort; auch die Anmeldung läuft nur dort.
              </li>
              <li>
                <strong>Grenzen:</strong> {RATE_LIMITS.mcp} Anfragen pro Minute und Client, davon höchstens{" "}
                {RATE_LIMITS.mcpDetails} nach Tourendetails.
              </li>
              <li>
                <strong>Datenschutz:</strong> Was du fragst, erfährt zuerst der Anbieter deines Assistenten. Was bei
                UtoTouren ankommt, steht in der{" "}
                <Link href="/privacy" className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800">
                  Datenschutzerklärung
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
