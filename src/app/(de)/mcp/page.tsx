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
              Das{" "}
              <ExternalLink href="https://modelcontextprotocol.io" locale="de">
                Model Context Protocol (MCP)
              </ExternalLink>{" "}
              ist ein offener Standard, über den KI-Assistenten auf externe Daten zugreifen. Über die MCP-Schnittstelle
              von UtoTouren kann ein Assistent dieselben Tourendaten abfragen, die du auf dieser Website siehst, zum
              Beispiel: «Welche Hochtouren bis ZS mit freien Plätzen gibt es im Juli?» oder «Wie oft wurde der Piz Palü
              seit 2015 angeboten?»
            </p>
            <p className="mt-2">Die Schnittstelle ist öffentlich und benötigt keine Anmeldung.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Einrichtung</h2>
            <p>Füge diese Server-URL in deinem KI-Assistenten als benutzerdefinierten Konnektor hinzu:</p>
            <CodeBlock label="Server-URL" className="mt-2">
              {MCP_URL}
            </CodeBlock>
            <p className="mt-2">
              Je nach Assistent heisst das «Konnektor», «Plugin», «App» oder «Connector». Wie das genau geht, erklären
              die offiziellen Hilfeseiten:
            </p>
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
            <p>
              Clients mit Unterstützung für «Streamable HTTP» verbinden sich direkt mit der Server-URL. Clients, die nur
              lokale Server (stdio) unterstützen, können <code className={inlineCodeClass}>mcp-remote</code> verwenden:
            </p>
            <CodeBlock label="Konfiguration für mcp-remote" className="mt-2">
              {MCP_REMOTE_CONFIG}
            </CodeBlock>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Verfügbare Werkzeuge</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <code className={inlineCodeClass}>search_tours</code> – Touren nach Datum, Tourenart, Schwierigkeit
                (auch als Bereich, z. B. WS bis ZS), Gruppe, Status, Dauer, Wochentagen, Titel oder Tourenleitung
                suchen. Ohne Datumsangabe werden nur kommende Touren geliefert.
              </li>
              <li>
                <code className={inlineCodeClass}>get_tour_details</code> – Route, Ausrüstung, Reiseroute, Unterkunft,
                Kosten und Anmeldebeginn einer Tour.
              </li>
              <li>
                <code className={inlineCodeClass}>get_reference_data</code> – gültige Tourenarten, Gruppen, Status und
                Schwierigkeitsskalen.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Hinweise und Grenzen</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                Die Daten stammen von{" "}
                <ExternalLink href="https://www.sac-uto.ch" locale="de">
                  sac-uto.ch
                </ExternalLink>{" "}
                und werden täglich aktualisiert. Massgebend sind immer die Angaben auf sac-uto.ch; die Anmeldung erfolgt
                ausschliesslich dort.
              </li>
              <li>
                Pro Client sind {RATE_LIMITS.mcp} Anfragen pro Minute möglich, davon höchstens {RATE_LIMITS.mcpDetails}{" "}
                Abfragen von Tourendetails.
              </li>
              <li>Suchergebnisse werden seitenweise geliefert (höchstens 100 Touren pro Anfrage).</li>
              <li>
                Was du fragst, erfährt zuerst der Anbieter deines Assistenten. Wie UtoTouren mit den Anfragen umgeht,
                die der Assistent schickt, steht in der{" "}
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
