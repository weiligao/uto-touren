import { ExternalLink } from "@/app/components/ExternalLink";
import { BackToHomeLink } from "@/app/components/BackToHomeLink";
import { GermanOnlyNote } from "@/app/components/GermanOnlyNote";
import { DEFAULT_LOCALE, localePath } from "@/lib/i18n";
import { BrandHeader } from "@/app/components/BrandHeader";
import { pageMetadata } from "@/app/seo";
import Link from "next/link";

export const metadata = pageMetadata({
  path: "/privacy",
  title: "Datenschutz",
  description:
    "Datenschutzerklärung für UtoTouren. Minimale Datenerhebung, freiwilliges Konto ohne Namen und E-Mail-Adresse. Gehostet auf Vercel mit anonymisierten Analysen.",
  noindex: true,
});

export default function PrivacyPage() {
  return (
    <div className="flex-1">
      <BrandHeader locale={DEFAULT_LOCALE} languageHref={localePath("en", "/")} />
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
              Wir erheben so wenig Daten wie möglich. Über dich speichern wir nur kurzlebige, pseudonymisierte Zähler
              zur Begrenzung von Anfragen (siehe «Anfragebegrenzung und MCP-Schnittstelle») und, wenn du ein Konto
              anlegst, dieses Konto. Ein Konto ist freiwillig und kommt ohne Namen und E-Mail-Adresse aus (siehe «Konto
              und Anmeldung»). Einstellungen wie die Darstellung bleiben nur in deinem Browser gespeichert (siehe «Von
              uns selbst erhobene Daten»). Diese Erklärung entspricht den Anforderungen des Schweizer Bundesgesetzes
              über den Datenschutz (nDSG / revDSG), in Kraft seit 1. September 2023.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Verantwortliche Stelle</h2>
            <p>
              Verantwortlich für die Datenverarbeitung im Zusammenhang mit UtoTouren ist die Person, die diese Anwendung
              unter dem GitHub-Konto{" "}
              <ExternalLink href="https://github.com/weiligao" locale="de">
                github.com/weiligao
              </ExternalLink>{" "}
              betreibt. Für alle datenschutzrelevanten Anfragen verwende bitte den{" "}
              <ExternalLink href="https://github.com/weiligao/uto-touren/issues" locale="de">
                GitHub Issue Tracker
              </ExternalLink>
              .
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Von uns selbst erhobene Daten</h2>
            <p>UtoTouren selbst erhebt, speichert oder verarbeitet keine der folgenden Daten:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Namen oder E-Mail-Adressen</li>
              <li>Suchanfragen oder Nutzungsverlauf auf unseren Servern</li>
              <li>Cookies, die dich über Websites hinweg verfolgen oder der Werbung dienen</li>
            </ul>
            <p className="mt-2">
              Einige Angaben speichert dein Browser lokal (localStorage), damit sie beim nächsten Besuch noch gelten.
              Sie bleiben auf deinem Gerät, werden nie an uns oder Dritte übertragen und verschwinden, wenn du die
              Website-Daten in deinem Browser löschst. Gespeichert wird nur, was du selbst wählst:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                <strong>Darstellung:</strong> Eintrag «theme» mit «light» oder «dark», wenn du in der Fusszeile «Hell»
                oder «Dunkel» wählst. Mit «Automatisch» wird der Eintrag gelöscht.
              </li>
              <li>
                <strong>Sprachhinweis:</strong> Eintrag «language-suggestion» mit «dismissed», wenn du den Hinweis auf
                die andere Sprachversion ausblendest oder die Sprache wechselst. Ob der Hinweis erscheint, entscheidet
                die Seite anhand der bevorzugten Sprachen, die dein Browser ohnehin mitteilt; diese Angabe wird weder
                gespeichert noch übertragen.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Konto und Anmeldung</h2>
            <p>
              Ein Konto ist freiwillig. Damit siehst du deine Favoriten auf allen deinen Geräten. Es hat keinen Namen
              und keine E-Mail-Adresse. Du meldest dich mit einem Passkey oder mit Google an. Für ein Konto speichern
              wir in unserer Datenbank bei Upstash:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                <strong>Konto:</strong> eine zufällige Kennung und den Zeitpunkt, zu dem du das Konto angelegt hast.
              </li>
              <li>
                <strong>Passkeys:</strong> für jeden Passkey den öffentlichen Schlüssel, einen Zähler, die vom Gerät
                gemeldeten Verbindungsarten (z. B. «internal») und den Zeitpunkt, zu dem du ihn hinzugefügt hast. Den
                privaten Schlüssel und deine Gesichts- oder Fingerabdruckdaten erhalten wir nie; sie bleiben auf deinem
                Gerät oder in deinem Passwortmanager.
              </li>
              <li>
                <strong>Google:</strong> wenn du Google nutzt, einen mit einem geheimen Schlüssel gebildeten Hashwert
                (HMAC-SHA-256) der Kennnummer, die Google für dein Google-Konto übermittelt, nie die Kennnummer selbst.
                Name, E-Mail-Adresse und Profilbild fragen wir bei Google nicht an.
              </li>
              <li>
                <strong>Favoriten:</strong> die SAC-Tournummern der Touren, die du mit dem Stern markierst.
              </li>
              <li>
                <strong>Sitzungen:</strong> für jeden Browser, in dem du angemeldet bist, einen Hashwert (SHA-256) des
                Sitzungsschlüssels.
              </li>
            </ul>
            <p className="mt-2">
              Hast du vor der Einführung der Konten Favoriten nur im Browser gespeichert (Eintrag «favorite-tours» im
              localStorage), übernehmen wir sie bei deiner ersten Anmeldung in dein Konto und löschen den Eintrag im
              Browser. Den Sitzungsschlüssel erhält dein Browser als Cookie «__Host-session». Während der Anmeldung
              kommen kurz die Cookies «__Host-webauthn» (höchstens 5 Minuten) und «__Host-google» (höchstens 10 Minuten)
              dazu. Diese Cookies braucht die Anmeldung; sie dienen weder der Verfolgung noch der Werbung.
            </p>
            <p className="mt-2">
              Eine Sitzung endet, wenn du dich abmeldest, spätestens aber 180 Tage nach ihrer letzten Nutzung. Das Konto
              mit allen Angaben löschen wir automatisch 2 Jahre nach seiner letzten Nutzung. Auf der Seite{" "}
              <Link href="/account" className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800">
                Konto
              </Link>{" "}
              kannst du es jederzeit selbst löschen: Dann sind alle Angaben sofort gelöscht, und du bist auf allen
              Geräten abgemeldet. Diese Bearbeitung ist nötig, um dir das Konto bereitzustellen, das du angelegt hast.
            </p>
            <p className="mt-2">
              Wählst du «Mit Google anmelden», leitet dich dein Browser zu Google weiter. Google erfährt dabei, dass du
              dich bei UtoTouren anmeldest, und bearbeitet diese Angabe gemäss der{" "}
              <ExternalLink href="https://policies.google.com/privacy" locale="de">
                Datenschutzerklärung von Google
              </ExternalLink>
              . Passkeys funktionieren ohne Dritte: Die Anmeldung läuft zwischen deinem Gerät und unserem Server.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Hosting und Server-Logs (Vercel)</h2>
            <p>
              Diese Anwendung wird von{" "}
              <ExternalLink href="https://vercel.com" locale="de">
                Vercel Inc.
              </ExternalLink>{" "}
              (650 California Street, San Francisco, CA 94108, USA) gehostet. Wie jeder Webhoster erfasst Vercel beim
              Abruf einer Seite automatisch Standard-Server-Logdaten. Dazu gehören IP-Adresse, Browsertyp, verweisende
              URL sowie Datum und Uhrzeit des Zugriffs. Diese Verarbeitung stützt sich auf unser berechtigtes Interesse
              am Betrieb eines funktionalen und sicheren Dienstes (Art. 31 nDSG). Logdaten werden von Vercel gemäss
              deren eigenen Richtlinien aufbewahrt und unterliegen der{" "}
              <ExternalLink href="https://vercel.com/legal/privacy-policy" locale="de">
                Datenschutzerklärung von Vercel
              </ExternalLink>
              .
            </p>
            <p className="mt-2">
              UtoTouren verwendet ausserdem <strong>Vercel Analytics</strong> und <strong>Vercel Speed Insights</strong>
              , um aggregierte, anonymisierte Nutzungsdaten zu erheben, darunter Seitenaufrufe, allgemeine geografische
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
              zu verhindern, ist die Anzahl Anfragen pro Client an die MCP-Schnittstelle, an die Abfrage von
              Tourendetails (z. B. beim Kalenderexport) und an die Anmeldung begrenzt. Dazu speichern wir einen mit
              einem geheimen Schlüssel gebildeten Hashwert (HMAC-SHA-256) der IP-Adresse – nie die IP-Adresse selbst –
              zusammen mit einem Anfragezähler für höchstens etwa zwei Minuten in unserer Datenbank bei{" "}
              <ExternalLink href="https://upstash.com" locale="de">
                Upstash
              </ExternalLink>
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
              Standardvertragsklauseln (SCC) ein. Einzelheiten findest du in der{" "}
              <ExternalLink href="https://vercel.com/legal/privacy-policy" locale="de">
                Datenschutzerklärung von Vercel
              </ExternalLink>
              .
            </p>
            <p className="mt-2">
              Die Datenbank für den Zwischenspeicher, die Anfragebegrenzung und die Konten wird von Upstash in einem
              Rechenzentrum in Frankfurt am Main (Deutschland) betrieben. Deutschland verfügt gemäss Schweizer
              Datenschutzrecht über einen angemessenen Datenschutz (Anhang 1 der Datenschutzverordnung, DSV).
              Einzelheiten findest du in der{" "}
              <ExternalLink href="https://upstash.com/trust/privacy" locale="de">
                Datenschutzerklärung von Upstash
              </ExternalLink>
              .
            </p>
            <p className="mt-2">
              Meldest du dich mit Google an, übermittelt Google LLC (USA) die Kennnummer deines Google-Kontos an unseren
              Server bei Vercel. Google LLC ist ebenfalls nach dem Swiss-U.S. Data Privacy Framework zertifiziert.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Drittanbieter-Datenquelle</h2>
            <p>
              UtoTouren zeigt Tourdaten an, die von{" "}
              <ExternalLink href="https://www.sac-uto.ch" locale="de">
                sac-uto.ch
              </ExternalLink>
              , der Website der SAC-Sektion Uto, abgerufen werden. Es werden ausschliesslich öffentlich zugängliche
              Tourenlisten abgerufen, zwischengespeichert und auf dieser Website sowie über die MCP-Schnittstelle
              angezeigt. Diese enthalten die Namen der Tourenleiterinnen und Tourenleiter, wie sie auf sac-uto.ch
              veröffentlicht sind. Wünschst du als Tourenleitung eine Korrektur oder Entfernung, wende dich bitte über
              den GitHub Issue Tracker an uns.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Deine Rechte nach nDSG</h2>
            <p>
              Das Schweizer Bundesgesetz über den Datenschutz gewährt dir folgende Rechte in Bezug auf deine
              personenbezogenen Daten:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                <strong>Auskunftsrecht:</strong> Du kannst eine Bestätigung verlangen, ob wir Daten über dich
                verarbeiten, und eine Kopie davon erhalten.
              </li>
              <li>
                <strong>Recht auf Berichtigung:</strong> Du kannst die Korrektur unrichtiger Daten verlangen.
              </li>
              <li>
                <strong>Recht auf Löschung:</strong> Du kannst die Löschung deiner Daten verlangen, sofern kein
                überwiegender legitimer Grund für deren Aufbewahrung besteht.
              </li>
              <li>
                <strong>Recht auf Einschränkung:</strong> Du kannst in bestimmten Fällen eine Einschränkung der
                Verarbeitung deiner Daten verlangen.
              </li>
              <li>
                <strong>Widerspruchsrecht:</strong> Du kannst der Verarbeitung auf Grundlage berechtigter Interessen
                widersprechen.
              </li>
            </ul>
            <p className="mt-2">
              Dein Konto kannst du auf der Seite «Konto» jederzeit selbst löschen. Weitere Angaben über dich speichern
              wir nicht; die meisten dieser Rechte für Server-Logdaten musst du deshalb direkt bei Vercel geltend
              machen. Um uns zu kontaktieren, nutze den{" "}
              <ExternalLink href="https://github.com/weiligao/uto-touren/issues" locale="de">
                GitHub Issue Tracker
              </ExternalLink>
              . Du hast ausserdem das Recht, beim{" "}
              <ExternalLink href="https://www.edoeb.admin.ch" locale="de">
                Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB)
              </ExternalLink>{" "}
              Beschwerde einzureichen.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
