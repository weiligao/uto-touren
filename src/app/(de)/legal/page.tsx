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
              UtoTouren ist eine kostenlose, quelloffene und nicht-kommerzielle Webanwendung, mit der du Touren der
              SAC-Sektion Uto suchst, filterst und in den Kalender exportierst. Quellcode:{" "}
              <ExternalLink href="https://github.com/weiligao/uto-touren" locale="de">
                github.com/weiligao/uto-touren
              </ExternalLink>
              .
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Keine Verbindung zur SAC-Sektion Uto</h2>
            <p>
              UtoTouren ist ein unabhängiges Projekt und <strong>nicht</strong> mit der SAC-Sektion Uto oder dem
              Schweizer Alpen-Club (SAC/CAS) verbunden, von diesen unterstützt oder offiziell anerkannt. Der Name SAC
              Uto und allfällige Markenzeichen gehören ihren Inhabern.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Datenquelle und Genauigkeit</h2>
            <p>
              Die Tourendaten stammen von{" "}
              <ExternalLink href="https://www.sac-uto.ch" locale="de">
                sac-uto.ch
              </ExternalLink>
              , der offiziellen Website der SAC-Sektion Uto, und sind deren Eigentum. UtoTouren übernimmt keine Gewähr
              für Richtigkeit, Vollständigkeit, Aktualität oder Verfügbarkeit der Daten. Prüfe die Angaben vor der
              Planung auf sac-uto.ch.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Nicht-kommerzielle Nutzung</h2>
            <p>UtoTouren erzielt keine Einnahmen, verkauft keine Daten und enthält keine Werbung.</p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Zulässige Nutzung</h2>
            <p>Mit der Nutzung von UtoTouren verpflichtest du dich, nicht:</p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li>
                Daten von sac-uto.ch oder UtoTouren massenhaft oder systematisch zu extrahieren (Scraping, Harvesting)
              </li>
              <li>
                Daten ohne Genehmigung der SAC-Sektion Uto weiterzuverbreiten, weiterzuverkaufen oder neu zu
                veröffentlichen
              </li>
              <li>UtoTouren kommerziell oder entgegen den Nutzungsbedingungen von sac-uto.ch zu nutzen</li>
              <li>Ratenlimits zu umgehen, UtoTouren zu überlasten oder den Betrieb zu stören</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Haftungsausschluss</h2>
            <p>
              UtoTouren wird «wie besehen» ohne jegliche Gewährleistung bereitgestellt. Soweit gesetzlich zulässig,
              haftet der Autor nicht für Verluste, Schäden oder Unannehmlichkeiten aus der Nutzung oder dem Vertrauen
              auf die angezeigten Informationen. Bergtouren sind mit Risiken verbunden: Konsultiere offizielle Quellen
              und im Zweifel eine Bergführerin oder einen Bergführer.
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
              Es gilt ausschliesslich Schweizer Recht unter Ausschluss der Kollisionsnormen. Ausschliesslicher
              Gerichtsstand ist, soweit gesetzlich zulässig, Zürich, Schweiz.
            </p>
          </section>

          <section>
            <h2 className="text-base font-semibold text-rock-900 mb-2">Kontakt</h2>
            <p>
              Für rechtliche Anfragen und Probleme eröffne ein Issue im{" "}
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
