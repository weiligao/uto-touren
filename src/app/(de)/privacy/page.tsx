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
              UtoTouren ist kostenlos und nicht-kommerziell. Über dich speichern wir nur kurzlebige, pseudonymisierte
              Zähler zur Begrenzung von Anfragen und, wenn du eines anlegst, dein Konto, ohne Namen und E-Mail-Adresse.
              Es gilt das Schweizer Datenschutzgesetz (nDSG).
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Verantwortliche Stelle</h2>
            <p>
              Verantwortlich ist die Person, die UtoTouren unter dem GitHub-Konto{" "}
              <ExternalLink href="https://github.com/weiligao" locale="de">
                github.com/weiligao
              </ExternalLink>{" "}
              betreibt. Anfragen zum Datenschutz nimmt der{" "}
              <ExternalLink href="https://github.com/weiligao/uto-touren/issues" locale="de">
                GitHub Issue Tracker
              </ExternalLink>{" "}
              entgegen.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Von uns selbst erhobene Daten</h2>
            <p>UtoTouren erhebt und speichert nicht:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>Namen oder E-Mail-Adressen</li>
              <li>Suchen, Filter oder Nutzungsverlauf auf unseren Servern</li>
              <li>Cookies, die dich verfolgen oder der Werbung dienen</li>
            </ul>
            <p className="mt-2">
              Dein Browser speichert lokal (localStorage), was beim nächsten Besuch noch gelten soll. Es wird nie an uns
              oder Dritte übertragen und verschwindet, wenn du die Website-Daten löschst:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                <strong>Darstellung:</strong> «theme» mit «light» oder «dark», wenn du «Hell» oder «Dunkel» wählst.
                «Automatisch» löscht den Eintrag.
              </li>
              <li>
                <strong>Sprachhinweis:</strong> «language-suggestion» mit «dismissed», wenn du den Hinweis auf die
                andere Sprachversion ausblendest oder die Sprache wechselst. Er richtet sich nach den Sprachen, die dein
                Browser mitteilt; diese werden weder gespeichert noch übertragen.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Konto und Anmeldung</h2>
            <p>
              Ein Konto ist freiwillig und zeigt dir deine Favoriten auf allen deinen Geräten. Du meldest dich mit einem
              Passkey oder mit Google an. Wir speichern dafür bei Upstash:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                <strong>Konto:</strong> eine zufällige Kennung und den Zeitpunkt der Erstellung.
              </li>
              <li>
                <strong>Passkeys:</strong> je Passkey den öffentlichen Schlüssel, einen Zähler, die vom Gerät gemeldeten
                Verbindungsarten (z. B. «internal») und den Zeitpunkt, zu dem du ihn hinzugefügt hast. Der private
                Schlüssel und deine Gesichts- oder Fingerabdruckdaten bleiben auf deinem Gerät oder in deinem
                Passwortmanager.
              </li>
              <li>
                <strong>Google:</strong> einen mit einem geheimen Schlüssel gebildeten Hashwert (HMAC-SHA-256) der
                Kennnummer deines Google-Kontos, nie die Kennnummer selbst. Name, E-Mail-Adresse und Profilbild fragen
                wir nicht an.
              </li>
              <li>
                <strong>Favoriten:</strong> die SAC-Tournummern.
              </li>
              <li>
                <strong>Sitzungen:</strong> je angemeldetem Browser einen Hashwert (SHA-256) des Sitzungsschlüssels.
              </li>
            </ul>
            <p className="mt-2">
              Die Anmeldung braucht das Cookie «__Host-session» und kurz «__Host-webauthn» (höchstens 5 Minuten) oder
              «__Host-google» (höchstens 10 Minuten). Sie dienen weder der Verfolgung noch der Werbung.
            </p>
            <p className="mt-2">
              Eine Sitzung endet, wenn du dich abmeldest, spätestens 180 Tage nach ihrer letzten Nutzung. Dein Konto
              löschen wir 2 Jahre nach seiner letzten Nutzung. Auf der Seite{" "}
              <Link href="/account" className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800">
                Konto
              </Link>{" "}
              kannst du es jederzeit selbst löschen: Dann sind alle Angaben sofort gelöscht, und du bist überall
              abgemeldet. Wir bearbeiten diese Angaben nur, um dir das Konto bereitzustellen.
            </p>
            <p className="mt-2">
              Wählst du «Mit Google anmelden», erfährt Google, dass du dich bei UtoTouren anmeldest. Es gilt die{" "}
              <ExternalLink href="https://policies.google.com/privacy" locale="de">
                Datenschutzerklärung von Google
              </ExternalLink>
              . Passkeys funktionieren ohne Dritte. Ob dein Gerät nach PIN, Fingerabdruck oder Gesicht fragt,
              entscheidet es selbst; UtoTouren verlangt es nicht.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Hosting und Server-Logs (Vercel)</h2>
            <p>
              UtoTouren läuft bei{" "}
              <ExternalLink href="https://vercel.com" locale="de">
                Vercel Inc.
              </ExternalLink>{" "}
              (650 California Street, San Francisco, CA 94108, USA). Vercel erfasst bei jedem Abruf Logdaten:
              IP-Adresse, Browsertyp, verweisende URL, aufgerufene Adresse (mit Filtern und Suchtext), Datum und
              Uhrzeit. Grundlage ist unser berechtigtes Interesse an einem funktionierenden und sicheren Dienst (Art. 31
              nDSG). Vercel bewahrt sie nach eigenen Richtlinien auf; es gilt die{" "}
              <ExternalLink href="https://vercel.com/legal/privacy-policy" locale="de">
                Datenschutzerklärung von Vercel
              </ExternalLink>
              .
            </p>
            <p className="mt-2">
              <strong>Vercel Analytics</strong> und <strong>Vercel Speed Insights</strong> erheben zusammengefasste,
              anonymisierte Nutzungsdaten, darunter Seitenaufrufe, ungefähre Region und Ladezeiten (Core Web Vitals).
              Sie verwenden keine Cookies, erheben keine Personendaten und identifizieren niemanden.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Anfragebegrenzung und MCP-Schnittstelle</h2>
            <p>
              KI-Assistenten können die Tourendaten über die{" "}
              <Link href="/mcp" className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800">
                MCP-Schnittstelle
              </Link>{" "}
              abfragen. Wir speichern ihre Suchanfragen nicht. Was du dem Assistenten schreibst, unterliegt den
              Bestimmungen seines Anbieters.
            </p>
            <p className="mt-2">
              Gegen Missbrauch begrenzen wir die Anfragen pro Client an die MCP-Schnittstelle, die Tourendetails (z. B.
              beim Kalenderexport), die Anmeldung und dein Konto (z. B. deine Favoriten). Dazu speichern wir bei{" "}
              <ExternalLink href="https://upstash.com" locale="de">
                Upstash
              </ExternalLink>{" "}
              für höchstens etwa zwei Minuten einen Zähler mit einem Hashwert der IP-Adresse (HMAC-SHA-256 mit geheimem
              Schlüssel), nie die IP-Adresse selbst. Grundlage ist unser berechtigtes Interesse am Schutz des Dienstes
              (Art. 31 nDSG).
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Internationale Datenübermittlung</h2>
            <p>
              Vercel verarbeitet die Logdaten in den USA. Es ist nach dem Swiss-U.S. Data Privacy Framework
              zertifiziert, das die Schweiz seit dem 15. September 2024 als angemessenen Datenschutz anerkennt, und
              setzt ergänzend Standardvertragsklauseln (SCC) ein.
            </p>
            <p className="mt-2">
              Die Datenbank für den Zwischenspeicher, die Anfragebegrenzung und die Konten betreibt Upstash in Frankfurt
              am Main. Deutschland bietet nach Schweizer Recht einen angemessenen Datenschutz (Anhang 1 der
              Datenschutzverordnung, DSV). Es gilt die{" "}
              <ExternalLink href="https://upstash.com/trust/privacy" locale="de">
                Datenschutzerklärung von Upstash
              </ExternalLink>
              .
            </p>
            <p className="mt-2">
              Meldest du dich mit Google an, übermittelt Google LLC (USA) die Kennnummer deines Google-Kontos an unseren
              Server bei Vercel. Auch Google LLC ist nach dem Swiss-U.S. Data Privacy Framework zertifiziert.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Datenquellen und Links</h2>
            <p>
              UtoTouren ruft die öffentlichen Tourenlisten von{" "}
              <ExternalLink href="https://www.sac-uto.ch" locale="de">
                sac-uto.ch
              </ExternalLink>{" "}
              ab, speichert sie zwischen und zeigt sie hier und über die MCP-Schnittstelle. Sie enthalten die Namen der
              Tourenleiterinnen und Tourenleiter, wie sie dort veröffentlicht sind. Wünschst du als Tourenleitung eine
              Korrektur oder Entfernung, melde dich über den{" "}
              <ExternalLink href="https://github.com/weiligao/uto-touren/issues" locale="de">
                GitHub Issue Tracker
              </ExternalLink>
              . Folgst du einem Link, gilt der Datenschutz der verlinkten Seite.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Deine Rechte</h2>
            <p>
              Nach dem nDSG hast du das Recht auf Auskunft, Berichtigung und Löschung deiner Daten, auf Einschränkung
              ihrer Bearbeitung und auf Widerspruch. Dein Konto kannst du auf der Seite{" "}
              <Link href="/account" className="text-glacier-600 underline underline-offset-2 hover:text-glacier-800">
                Konto
              </Link>{" "}
              selbst löschen; weitere Angaben über dich speichern wir nicht. Für Server-Logdaten wende dich direkt an
              Vercel, für alles andere an den{" "}
              <ExternalLink href="https://github.com/weiligao/uto-touren/issues" locale="de">
                GitHub Issue Tracker
              </ExternalLink>
              . Du kannst dich auch beim{" "}
              <ExternalLink href="https://www.edoeb.admin.ch" locale="de">
                Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB)
              </ExternalLink>{" "}
              beschweren.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
