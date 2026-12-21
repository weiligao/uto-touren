import { ExternalLink } from "@/app/components/ExternalLink";
import { BackToHomeLink } from "@/app/components/BackToHomeLink";
import { GermanOnlyNote } from "@/app/components/GermanOnlyNote";
import { DEFAULT_LOCALE, localePath } from "@/lib/i18n";
import { BrandHeader } from "@/app/components/BrandHeader";
import { pageMetadata } from "@/app/seo";

export const metadata = pageMetadata({
  path: "/legal",
  title: "Impressum",
  description:
    "Impressum für UtoTouren. Diese App ist nicht mit der SAC-Sektion Uto verbunden. Daten stammen von sac-uto.ch.",
  noindex: true,
});

export default function LegalPage() {
  return (
    <div className="flex-1">
      <BrandHeader locale={DEFAULT_LOCALE} languageHref={localePath("en", "/")} />
      <main id="main-content" className="max-w-3xl mx-auto px-4 py-10">
        <BackToHomeLink locale={DEFAULT_LOCALE} />
        <GermanOnlyNote />
        <h1 className="text-2xl font-bold text-rock-900 mb-2">Impressum</h1>
        <p className="text-sm text-rock-500 mb-8">Stand: Dezember 2026</p>

        <div className="prose prose-sm prose-gray max-w-none space-y-6 text-rock-700">
          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Über diese Anwendung</h2>
            <p>
              UtoTouren ist eine kostenlose, quelloffene, nicht-kommerzielle Webanwendung, mit der Nutzer Tourenlisten
              der SAC-Sektion Uto suchen, filtern und als Kalenderdateien exportieren können. Der Quellcode ist
              öffentlich verfügbar unter{" "}
              <ExternalLink href="https://github.com/weiligao/uto-touren" locale="de">
                github.com/weiligao/uto-touren
              </ExternalLink>
              .
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Keine Verbindung zur SAC-Sektion Uto</h2>
            <p>
              UtoTouren ist ein unabhängiges Projekt. Es ist <strong>nicht</strong> mit der SAC-Sektion Uto oder dem
              Schweizer Alpen-Club (SAC/CAS) verbunden, von diesen unterstützt, gesponsert oder offiziell anerkannt. Der
              Name SAC Uto sowie allfällige Markenzeichen sind Eigentum ihrer jeweiligen Inhaber.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Datenquelle und Genauigkeit</h2>
            <p>
              Die von UtoTouren angezeigten Tourdaten werden von{" "}
              <ExternalLink href="https://www.sac-uto.ch" locale="de">
                sac-uto.ch
              </ExternalLink>
              , der offiziellen Website der SAC-Sektion Uto, abgerufen. Die angezeigten Daten sind Eigentum der
              SAC-Sektion Uto.
            </p>
            <p className="mt-2">
              UtoTouren übernimmt keine Gewähr für die Richtigkeit, Vollständigkeit, Aktualität oder Verfügbarkeit der
              Daten. Überprüfe Tourdetails stets direkt auf der{" "}
              <ExternalLink href="https://www.sac-uto.ch" locale="de">
                offiziellen SAC-Uto-Website
              </ExternalLink>{" "}
              bevor du Planungen vornimmst.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Nicht-kommerzielle Nutzung</h2>
            <p>
              Diese Anwendung ist vollständig nicht-kommerziell. Sie erzielt keine Einnahmen, verkauft keine Daten an
              Dritte und enthält keine Werbung. Sie wird kostenlos und ausschliesslich als Hilfsmittel für Nutzer von
              sac-uto.ch bereitgestellt.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Zulässige Nutzung</h2>
            <p>Mit der Nutzung von UtoTouren erklärst du dich damit einverstanden, Folgendes zu unterlassen:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                Diese Anwendung zum Massen-Scraping, Harvesting oder systematischen Extrahieren von Daten von sac-uto.ch
                oder UtoTouren selbst zu nutzen
              </li>
              <li>
                Über diese Anwendung erhaltene Daten ohne Genehmigung der SAC-Sektion Uto weiterzuverbreiten,
                weiterzuverkaufen oder neu zu veröffentlichen
              </li>
              <li>
                Diese Anwendung für kommerzielle Zwecke oder in einer Weise zu nutzen, die gegen die Nutzungsbedingungen
                von sac-uto.ch verstösst
              </li>
              <li>Ratenlimits zu umgehen, die Anwendung zu überlasten oder ihren Betrieb zu stören</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Haftungsausschluss</h2>
            <p>
              UtoTouren wird «wie besehen» ohne jegliche Gewährleistung bereitgestellt. Der Autor übernimmt, soweit
              gesetzlich zulässig, keine Haftung für Verluste, Schäden oder Unannehmlichkeiten, die aus der Nutzung
              dieser Anwendung oder dem Vertrauen auf die darin angezeigten Informationen entstehen. Die Nutzung von
              Bergtoureninformationen ist mit inhärenten Risiken verbunden. Konsultiere stets offizielle Quellen und
              qualifizierte Bergführer.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Open-Source-Lizenz</h2>
            <p>
              UtoTouren steht unter der{" "}
              <ExternalLink href="https://github.com/weiligao/uto-touren/blob/main/LICENSE" locale="de">
                MIT-Lizenz
              </ExternalLink>
              .
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Anwendbares Recht und Gerichtsstand</h2>
            <p>
              Diese Bedingungen und allfällige Streitigkeiten aus der Nutzung dieser Anwendung unterliegen
              ausschliesslich Schweizer Recht unter Ausschluss der Kollisionsnormen. Ausschliesslicher Gerichtsstand für
              Streitigkeiten ist, soweit gesetzlich zulässig, Zürich, Schweiz.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Kontakt</h2>
            <p>
              Für rechtliche Anfragen oder zur Meldung von Problemen eröffne bitte ein Issue im{" "}
              <ExternalLink href="https://github.com/weiligao/uto-touren/issues" locale="de">
                GitHub-Repository
              </ExternalLink>
              .
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
