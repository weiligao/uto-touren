import { RATE_LIMITS } from "@/lib/constants";
import type { Metadata } from "next";
import Link from "next/link";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://uto-touren.vercel.app";
const MCP_URL = `${BASE_URL}/api/mcp`;

export const metadata: Metadata = {
  title: "MCP-Schnittstelle",
  description: "Touren der SAC-Sektion Uto mit KI-Assistenten wie Claude durchsuchen – über die öffentliche MCP-Schnittstelle von UtoTouren.",
};

const inlineCodeClass = "bg-gray-100 rounded px-1 py-0.5 text-xs";

/**
 * Preformatted, horizontally scrollable code block. Focusable so keyboard users
 * can scroll long lines (WCAG 2.1.1). A focusable scroll container needs a role and
 * accessible name, hence role="region" with aria-label.
 */
function CodeBlock({ label, children, className = "" }: { label: string; children: string; className?: string }) {
  return (
    <pre
      tabIndex={0}
      role="region"
      aria-label={label}
      className={`bg-gray-900 text-gray-100 rounded-md px-3 py-2 text-xs overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${className}`}
    >
      <code>{children}</code>
    </pre>
  );
}
export default function McpPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <main id="main-content" className="max-w-3xl mx-auto px-4 py-10">
        <Link href="/" className="text-sm text-blue-600 hover:underline mb-6 inline-block">
          <span aria-hidden="true">←</span> Zurück zu UtoTouren
        </Link>

        <h1 className="text-2xl font-bold text-gray-900 mb-2">MCP-Schnittstelle für KI-Assistenten</h1>
        <p className="text-sm text-gray-500 mb-8">
          Touren und Kurse der SAC-Sektion Uto mit Claude oder anderen KI-Assistenten durchsuchen.
        </p>

        <div className="space-y-6 text-sm text-gray-700">
          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">Was ist das?</h2>
            <p>
              Das{" "}
              <a
                href="https://modelcontextprotocol.io"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline underline-offset-2 hover:text-blue-800"
              >
                Model Context Protocol (MCP)
                <span className="sr-only"> (öffnet neuen Tab)</span>
              </a>{" "}
              ist ein offener Standard, über den KI-Assistenten auf externe Daten zugreifen. Über die
              MCP-Schnittstelle von UtoTouren kann ein Assistent dieselben Tourendaten abfragen, die Sie auf
              dieser Website sehen, zum Beispiel: «Welche Hochtouren bis ZS mit freien Plätzen gibt es im Juli?»
              oder «Wie oft wurde der Piz Palü seit 2015 angeboten?»
            </p>
            <p className="mt-2">
              Die Schnittstelle ist öffentlich und benötigt keine Anmeldung.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">Server-URL</h2>
            <CodeBlock label="Server-URL">{MCP_URL}</CodeBlock>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">Einrichtung</h2>
            <h3 className="font-semibold text-gray-900 mt-3 mb-1">Claude (Desktop, Web und Mobile)</h3>
            <ol className="list-decimal pl-5 space-y-2">
              <li>
                Konnektoren öffnen:
                <ul className="list-disc pl-5 mt-1 space-y-1">
                  <li>
                    Claude Desktop: <strong>Profil → Einstellungen → Plugins → Plugins durchsuchen</strong>
                  </li>
                  <li>
                    Browser:{" "}
                    <a
                      href="https://claude.ai/customize/connectors"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 underline underline-offset-2 hover:text-blue-800"
                    >
                      claude.ai/customize/connectors
                      <span className="sr-only"> (öffnet neuen Tab)</span>
                    </a>
                  </li>
                  <li>
                    Claude-App: <strong>Profil → Einstellungen → Konnektoren</strong>
                  </li>
                </ul>
              </li>
              <li>
                Konnektor hinzufügen:
                <ul className="list-disc pl-5 mt-1 space-y-1">
                  <li>
                    Desktop und Browser: <strong>Hinzufügen → Benutzerdefinierten Konnektor hinzufügen</strong>
                  </li>
                  <li>
                    Claude-App: <strong>«+»-Symbol → Benutzerdefinierten Konnektor</strong>
                  </li>
                </ul>
              </li>
              <li>
                Geben Sie einen Namen (z. B. «UtoTouren») und die obige Server-URL ein. Eine Anmeldung ist nicht
                nötig.
              </li>
            </ol>
            <p className="mt-2">Mit einem kostenlosen Konto ist ein benutzerdefinierter Konnektor möglich.</p>

            <h3 className="font-semibold text-gray-900 mt-4 mb-1">Claude Code</h3>
            <p className="mb-2">
              Wenn Sie UtoTouren wie oben hinzugefügt haben und in Claude Code mit demselben Konto angemeldet sind, steht
              es dort automatisch zur Verfügung. Andernfalls:
            </p>
            <CodeBlock label="Befehl für Claude Code">{`claude mcp add --transport http uto-touren ${MCP_URL}`}</CodeBlock>

            <h3 className="font-semibold text-gray-900 mt-4 mb-1">Andere MCP-Clients</h3>
            <p>
              Clients mit Unterstützung für «Streamable HTTP» verbinden sich direkt mit der Server-URL.
              Clients, die nur lokale Server (stdio) unterstützen, können{" "}
              <code className={inlineCodeClass}>mcp-remote</code> verwenden:
            </p>
            <CodeBlock label="Konfiguration für mcp-remote" className="mt-2">{`{
  "mcpServers": {
    "uto-touren": {
      "command": "npx",
      "args": ["-y", "mcp-remote", "${MCP_URL}"]
    }
  }
}`}</CodeBlock>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">Verfügbare Werkzeuge</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                <code className={inlineCodeClass}>search_tours</code> – Touren nach Datum, Tourenart, Schwierigkeit
                (auch als Bereich, z. B. WS bis ZS), Gruppe, Status, Dauer, Wochentagen, Titel oder Tourenleitung
                suchen. Ohne Datumsangabe werden nur kommende Touren geliefert.
              </li>
              <li>
                <code className={inlineCodeClass}>get_tour_details</code> – Route, Ausrüstung, Reiseroute,
                Unterkunft, Kosten und Anmeldebeginn einer Tour.
              </li>
              <li>
                <code className={inlineCodeClass}>get_reference_data</code> – gültige Tourenarten, Gruppen,
                Status und Schwierigkeitsskalen.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-gray-900 mb-2">Hinweise und Grenzen</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>
                Die Daten stammen von{" "}
                <a
                  href="https://www.sac-uto.ch"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 underline underline-offset-2 hover:text-blue-800"
                >
                  sac-uto.ch
                  <span className="sr-only"> (öffnet neuen Tab)</span>
                </a>{" "}
                und werden täglich aktualisiert. Massgebend sind immer die Angaben auf sac-uto.ch; die Anmeldung
                erfolgt ausschliesslich dort.
              </li>
              <li>
                Pro Client sind {RATE_LIMITS.mcp} Anfragen pro Minute möglich, davon höchstens{" "}
                {RATE_LIMITS.mcpDetails} Abfragen von Tourendetails.
              </li>
              <li>Suchergebnisse werden seitenweise geliefert (höchstens 100 Touren pro Anfrage).</li>
              <li>
                Hinweise zum Datenschutz finden Sie in der{" "}
                <Link href="/privacy" className="text-blue-600 underline underline-offset-2 hover:text-blue-800">Datenschutzerklärung</Link>.
              </li>
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
