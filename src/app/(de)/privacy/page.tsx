import { BackToHomeLink } from "@/app/components/BackToHomeLink";
import { GermanOnlyNote } from "@/app/components/GermanOnlyNote";
import { DEFAULT_LOCALE, localePath } from "@/lib/i18n";
import { BrandHeader, HomeLink } from "@/app/components/BrandHeader";
import { pageMetadata } from "@/app/seo";
import Link from "next/link";

export const metadata = pageMetadata({
  path: "/privacy",
  title: "Datenschutz",
  description:
    "Datenschutzerklärung für UtoTouren. Keine Nutzerkonten, minimale Datenerhebung. Gehostet auf Vercel mit anonymisierten Analysen.",
  noindex: true,
});

export default function PrivacyPage() {
  return (
    <div className="flex-1">
      <BrandHeader compact languageHref={localePath("en", "/")}>
        <HomeLink locale={DEFAULT_LOCALE} size="md" />
      </BrandHeader>
      <main id="main-content" className="max-w-3xl mx-auto px-4 py-10">
        <BackToHomeLink locale={DEFAULT_LOCALE} />
        <GermanOnlyNote />
        <h1 className="text-2xl font-bold text-rock-900 mb-2">Datenschutzerklärung</h1>
        <p className="text-sm text-rock-500 mb-8">Stand: Dezember 2026</p>

        <div className="prose prose-sm prose-gray max-w-none space-y-6 text-rock-700">
          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Überblick</h2>
            <p>
              UtoTouren ist eine kostenlose, nicht-kommerzielle Webanwendung. Wir verpflichten uns zur Datensparsamkeit:
              Wir erheben so wenig Daten wie möglich und speichern keine personenbezogenen Informationen über unsere
              Nutzer – abgesehen von kurzlebigen, pseudonymisierten Zählern zur Begrenzung von Anfragen (siehe
              «Anfragebegrenzung und MCP-Schnittstelle»). Eine gewählte Darstellung (hell oder dunkel) und ob Sie den
              Hinweis auf die andere Sprachversion ausgeblendet haben, bleiben nur in Ihrem Browser gespeichert. Diese
              Erklärung entspricht den Anforderungen des Schweizer Bundesgesetzes über den Datenschutz (nDSG / revDSG),
              in Kraft seit 1. September 2023.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Verantwortliche Stelle</h2>
            <p>
              Verantwortlich für die Datenverarbeitung im Zusammenhang mit UtoTouren ist die Person, die diese Anwendung
              unter dem GitHub-Konto{" "}
              <a
                href="https://github.com/weiligao"
                target="_blank"
                rel="noopener noreferrer"
                className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800"
              >
                github.com/weiligao
                <span className="sr-only"> (öffnet neuen Tab)</span>
              </a>{" "}
              betreibt. Für alle datenschutzrelevanten Anfragen verwenden Sie bitte den{" "}
              <a
                href="https://github.com/weiligao/uto-touren/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800"
              >
                GitHub Issue Tracker
                <span className="sr-only"> (öffnet neuen Tab)</span>
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Von uns selbst erhobene Daten</h2>
            <p>UtoTouren selbst erhebt, speichert oder verarbeitet keine der folgenden Daten:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Namen, E-Mail-Adressen oder sonstige Kontoinformationen</li>
              <li>Suchanfragen oder Nutzungsverlauf auf unseren Servern</li>
              <li>Von uns gesetzte Cookies zur Verfolgung oder Identifizierung</li>
            </ul>
            <p className="mt-2">
              Wählen Sie in der Fusszeile unter «Darstellung» die Einstellung «Hell» oder «Dunkel», speichert Ihr
              Browser diese Wahl lokal (localStorage, Eintrag «theme»), damit sie beim nächsten Besuch gilt. Der Eintrag
              enthält nur «light» oder «dark», wird nie an uns oder Dritte übertragen und wird gelöscht, sobald Sie
              «Automatisch» wählen oder die Website-Daten in Ihrem Browser löschen. Ohne Ihre Wahl wird nichts
              gespeichert.
            </p>
            <p className="mt-2">
              Bevorzugt Ihr Browser die andere Sprache als die angezeigte Seite (Englisch auf einer deutschen Seite oder
              Deutsch auf einer englischen), weist ein kleiner Hinweis am unteren Rand auf die andere Sprachversion hin.
              Dafür prüft die Seite in Ihrem Browser die bevorzugten Sprachen, die Ihr Browser ohnehin mitteilt; diese
              Angabe wird weder gespeichert noch übertragen. Blenden Sie den Hinweis aus oder wechseln Sie die Sprache,
              speichert Ihr Browser das lokal (localStorage, Eintrag «language-suggestion», Wert «dismissed»), damit der
              Hinweis nicht wieder erscheint. Auch dieser Eintrag wird nie an uns oder Dritte übertragen und
              verschwindet, wenn Sie die Website-Daten in Ihrem Browser löschen.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Hosting und Server-Logs (Vercel)</h2>
            <p>
              Diese Anwendung wird von{" "}
              <a
                href="https://vercel.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800"
              >
                Vercel Inc.
                <span className="sr-only"> (öffnet neuen Tab)</span>
              </a>{" "}
              (650 California Street, San Francisco, CA 94108, USA) gehostet. Wie jeder Webhoster erfasst Vercel beim
              Abruf einer Seite automatisch Standard-Server-Logdaten. Dazu gehören IP-Adresse, Browsertyp, verweisende
              URL sowie Datum und Uhrzeit des Zugriffs. Diese Verarbeitung stützt sich auf unser berechtigtes Interesse
              am Betrieb eines funktionalen und sicheren Dienstes (Art. 31 nDSG). Logdaten werden von Vercel gemäss
              deren eigenen Richtlinien aufbewahrt und unterliegen der{" "}
              <a
                href="https://vercel.com/legal/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800"
              >
                Datenschutzerklärung von Vercel
                <span className="sr-only"> (öffnet neuen Tab)</span>
              </a>
              .
            </p>
            <p className="mt-2">
              UtoTouren verwendet ausserdem <strong>Vercel Analytics</strong> und <strong>Vercel Speed Insights</strong>
              , um aggregierte, anonymisierte Nutzungsdaten zu erheben — darunter Seitenaufrufe, allgemeine geografische
              Regionen sowie Core-Web-Vitals-Metriken zur Leistungsüberwachung. Diese Dienste verwenden keine Cookies,
              erheben keine personenbezogenen Daten und ermöglichen keine Identifizierung einzelner Nutzer.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Anfragebegrenzung und MCP-Schnittstelle</h2>
            <p>
              Über die öffentliche{" "}
              <Link href="/mcp" className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800">
                MCP-Schnittstelle
              </Link>{" "}
              können KI-Assistenten die Tourendaten abfragen. Dabei werden keine Suchanfragen gespeichert. Um Missbrauch
              zu verhindern, ist die Anzahl Anfragen pro Client an die MCP-Schnittstelle und an die Abfrage von
              Tourendetails (z. B. beim Kalenderexport) begrenzt. Dazu speichern wir einen mit einem geheimen Schlüssel
              gebildeten Hashwert (HMAC-SHA-256) der IP-Adresse – nie die IP-Adresse selbst – zusammen mit einem
              Anfragezähler für höchstens etwa zwei Minuten in unserer Datenbank bei{" "}
              <a
                href="https://upstash.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800"
              >
                Upstash
                <span className="sr-only"> (öffnet neuen Tab)</span>
              </a>
              . Diese Verarbeitung stützt sich auf unser berechtigtes Interesse am Schutz des Dienstes (Art. 31 nDSG).
              Welche Daten der verwendete KI-Assistent selbst verarbeitet, richtet sich nach den Bestimmungen seines
              Anbieters.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Internationale Datenübermittlung</h2>
            <p>
              Da UtoTouren auf Vercel gehostet wird, werden Server-Logdaten in den USA verarbeitet. Vercel ist nach dem
              Swiss-U.S. Data Privacy Framework zertifiziert; die Schweiz anerkennt für Unternehmen mit dieser
              Zertifizierung seit dem 15. September 2024 einen angemessenen Datenschutz. Ergänzend setzt Vercel
              Standardvertragsklauseln (SCC) ein. Einzelheiten finden Sie in der{" "}
              <a
                href="https://vercel.com/legal/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800"
              >
                Datenschutzerklärung von Vercel
                <span className="sr-only"> (öffnet neuen Tab)</span>
              </a>
              .
            </p>
            <p className="mt-2">
              Die Datenbank für den Zwischenspeicher und die Anfragebegrenzung wird von Upstash in einem Rechenzentrum
              in Frankfurt am Main (Deutschland) betrieben. Deutschland verfügt gemäss Schweizer Datenschutzrecht über
              einen angemessenen Datenschutz (Anhang 1 der Datenschutzverordnung, DSV). Einzelheiten finden Sie in der{" "}
              <a
                href="https://upstash.com/trust/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800"
              >
                Datenschutzerklärung von Upstash
                <span className="sr-only"> (öffnet neuen Tab)</span>
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Drittanbieter-Datenquelle</h2>
            <p>
              UtoTouren zeigt Tourdaten an, die von{" "}
              <a
                href="https://www.sac-uto.ch"
                target="_blank"
                rel="noopener noreferrer"
                className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800"
              >
                sac-uto.ch
                <span className="sr-only"> (öffnet neuen Tab)</span>
              </a>
              , der Website der SAC-Sektion Uto, abgerufen werden. Es werden ausschliesslich öffentlich zugängliche
              Tourenlisten abgerufen, zwischengespeichert und auf dieser Website sowie über die MCP-Schnittstelle
              angezeigt. Diese enthalten die Namen der Tourenleiterinnen und Tourenleiter, wie sie auf sac-uto.ch
              veröffentlicht sind. Wünschen Sie als Tourenleitung eine Korrektur oder Entfernung, wenden Sie sich bitte
              über den GitHub Issue Tracker an uns.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Ihre Rechte nach nDSG</h2>
            <p>
              Das Schweizer Bundesgesetz über den Datenschutz gewährt Ihnen folgende Rechte in Bezug auf Ihre
              personenbezogenen Daten:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                <strong>Auskunftsrecht</strong> — Sie können eine Bestätigung verlangen, ob wir Daten über Sie
                verarbeiten, und eine Kopie davon erhalten.
              </li>
              <li>
                <strong>Recht auf Berichtigung</strong> — Sie können die Korrektur unrichtiger Daten verlangen.
              </li>
              <li>
                <strong>Recht auf Löschung</strong> — Sie können die Löschung Ihrer Daten verlangen, sofern kein
                überwiegender legitimer Grund für deren Aufbewahrung besteht.
              </li>
              <li>
                <strong>Recht auf Einschränkung</strong> — Sie können in bestimmten Fällen eine Einschränkung der
                Verarbeitung Ihrer Daten verlangen.
              </li>
              <li>
                <strong>Widerspruchsrecht</strong> — Sie können der Verarbeitung auf Grundlage berechtigter Interessen
                widersprechen.
              </li>
            </ul>
            <p className="mt-2">
              Da UtoTouren selbst keine personenbezogenen Daten speichert, müssen die meisten dieser Rechte für
              Server-Logdaten direkt bei Vercel geltend gemacht werden. Um uns zu kontaktieren, nutzen Sie den{" "}
              <a
                href="https://github.com/weiligao/uto-touren/issues"
                target="_blank"
                rel="noopener noreferrer"
                className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800"
              >
                GitHub Issue Tracker
                <span className="sr-only"> (öffnet neuen Tab)</span>
              </a>
              . Sie haben ausserdem das Recht, beim{" "}
              <a
                href="https://www.edoeb.admin.ch"
                target="_blank"
                rel="noopener noreferrer"
                className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800"
              >
                Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB)
                <span className="sr-only"> (öffnet neuen Tab)</span>
              </a>{" "}
              Beschwerde einzureichen.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
