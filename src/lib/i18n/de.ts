import { STATUS_ARIA_LABELS, STATUS_LABELS, TOUR_TYPES } from "@/lib/constants";
import { TOUR_TYPE_PAGES } from "@/lib/tour-type-pages";
import type { TourStatus } from "@/lib/types";
import { shortTourType } from "./short-type";

/**
 * German UI text (Swiss Standard German: "ss", never "ß"). The source dictionary: other
 * languages must have the same shape (`Messages`), so a missing string fails the type
 * check.
 *
 * SAC's vocabulary (tour types, statuses, tour type page texts) is looked up from the
 * German source lists in constants.ts and tour-type-pages.ts, which the MCP endpoint
 * also reads, so it stays one list. Free text from SAC (titles, leader names, details)
 * is never translated and never goes through here.
 */

const TOUR_TYPE_LABELS: ReadonlyMap<string, string> = new Map(TOUR_TYPES.map((t) => [t.value, t.label]));
const TOUR_TYPE_PAGE_TEXT: ReadonlyMap<string, { name: string; intro: string }> = new Map(
  TOUR_TYPE_PAGES.map((page) => [page.slug, { name: page.name, intro: page.intro }]),
);

const STATUS: Record<TourStatus, string> = STATUS_LABELS;
const STATUS_SPOKEN: Record<TourStatus, string> = STATUS_ARIA_LABELS;

export const de = {
  /** BCP 47 tag for Intl formatting and the page's lang attribute. */
  intlLocale: "de-CH",

  /** Page titles and descriptions for search engines and link previews. */
  meta: {
    /** Open Graph locale (underscore form). */
    ogLocale: "de_CH",
    /** The site-wide link preview image (scripts/generate-og-image.mjs). */
    ogImage: "/og-image.png",
    /** Second line of a tour type page's preview image, under its name. */
    previewSubtitle: "der SAC-Sektion Uto",
    /**
     * Alt text of the tour type preview images. Next reads an image route's alt
     * statically, so the route files repeat it as a literal; TourTypePreview.test.ts
     * keeps them equal to this.
     */
    previewAlt: "Tourenart der SAC-Sektion Uto auf UtoTouren",
    siteTitle: "UtoTouren – Tourenprogramm der SAC-Sektion Uto",
    siteDescription:
      "Tourenprogramm der SAC-Sektion Uto: Touren und Kurse suchen, nach Jahr, Typ und Gruppe filtern und in Google Kalender oder als .ics-Datei exportieren.",
    shareDescription:
      "Tourenprogramm der SAC-Sektion Uto: Touren und Kurse suchen, filtern und in Google Kalender oder als .ics exportieren.",
    appDescription:
      "Touren und Kurse der SAC-Sektion Uto suchen, filtern und in Google Kalender oder als .ics-Datei exportieren.",
    keywords: [
      "SAC Uto",
      "SAC-Sektion Uto",
      "Touren",
      "Bergtouren",
      "Hochtour",
      "Skitour",
      "Klettern",
      "Wandern",
      "Alpen",
      "Kalender",
      "Google Kalender",
      "ics",
    ],
    tourTypeDescription: (intro: string): string =>
      `${intro} Mit Datum, Schwierigkeit und Status, zum Filtern und Exportieren in den Kalender.`,
  },

  common: {
    unknown: "Unbekannt",
    unknownDate: "Datum unbekannt",
    /** Appended (screen readers only) to links that open a new tab. */
    opensInNewTab: " (öffnet neuen Tab)",
    close: "Schliessen",
    skipToContent: "Zum Hauptinhalt springen",
  },

  /** SAC's fixed vocabulary, by code or value. Unknown values fall back to themselves. */
  data: {
    tourType: (code: string): string => TOUR_TYPE_LABELS.get(code) ?? code,
    tourTypeShort: (code: string): string => shortTourType(TOUR_TYPE_LABELS.get(code) ?? code),
    group: (value: string): string => value,
    eventType: (value: string): string => value,
    status: STATUS,
    statusSpoken: STATUS_SPOKEN,
    duration: (days: number): string => (days === 1 ? "1 Tag" : `${days} Tage`),
    /** Monday first; key is the JS day of the week (0 = Sunday). */
    weekdays: [
      { key: 1, short: "Mo", long: "Montag" },
      { key: 2, short: "Di", long: "Dienstag" },
      { key: 3, short: "Mi", long: "Mittwoch" },
      { key: 4, short: "Do", long: "Donnerstag" },
      { key: 5, short: "Fr", long: "Freitag" },
      { key: 6, short: "Sa", long: "Samstag" },
      { key: 0, short: "So", long: "Sonntag" },
    ],
    tourTypePage: (slug: string): { name: string; intro: string } =>
      TOUR_TYPE_PAGE_TEXT.get(slug) ?? { name: slug, intro: "" },
  },

  /** The link to the other language, in the header band. */
  languageSwitch: {
    /** The other language's name, in that language (shown with its lang attribute). */
    name: "English",
    lang: "en",
  },

  /**
   * The bar offering this language's version of a page to visitors whose browser
   * prefers this language, shown on the other language's pages (LanguageSuggestion).
   */
  languageSuggestion: {
    label: "Sprache",
    text: "Diese Seite gibt es auch auf Deutsch.",
    switch: "Auf Deutsch anzeigen",
    dismiss: "Nicht mehr anzeigen",
  },

  /** For pages that exist in German only (privacy, legal notice). */
  germanOnly: {
    note: "Diese Seite gibt es nur auf Deutsch.",
  },

  header: {
    homeLinkLabel: "UtoTouren – Startseite",
    tagline: "Touren und Kurse der SAC-Sektion Uto finden, filtern und in den Kalender übernehmen",
    backToHome: "Zurück zu UtoTouren",
    signIn: "Anmelden",
    account: "Konto",
  },

  auth: {
    title: "Anmelden",
    metaDescription: "Bei UtoTouren mit einem Passkey oder mit Google anmelden.",
    intro: "Mit einem Konto speicherst du deine Favoriten und siehst sie auf allen deinen Geräten.",
    passkeySignIn: "Mit Passkey anmelden",
    passkeyHint:
      "Ein Passkey ersetzt das Passwort: Du meldest dich mit Gesichtserkennung, Fingerabdruck oder der PIN deines Geräts an.",
    newHere: "Noch kein Konto?",
    passkeyCreate: "Konto mit Passkey erstellen",
    or: "oder",
    google: "Mit Google anmelden",
    googleHint: "Google teilt uns nur eine Kennnummer mit, nicht deinen Namen und nicht deine E-Mail-Adresse.",
    whatIsPasskey: "Was ist ein Passkey?",
    whatIsPasskeyText: [
      "Ein Passkey ist ein Schlüssel, den dein Gerät für UtoTouren erstellt und sicher aufbewahrt. Dein iCloud-Schlüsselbund, der Google Passwortmanager oder dein Passwortmanager übertragen ihn auf deine anderen Geräte.",
      "Auf einem Computer ohne deinen Passkey zeigt der Browser einen QR-Code: Scanne ihn mit dem Handy, auf dem der Passkey ist.",
      "Wir erhalten nur einen öffentlichen Schlüssel, nie deine Gesichts- oder Fingerabdruckdaten.",
    ],
    noPasskeySupport: "Dieser Browser unterstützt keine Passkeys. Du kannst dich mit Google anmelden.",
    working: "Einen Moment…",
    canceled: "Abgebrochen. Versuche es noch einmal, wenn du möchtest.",
    failed: "Die Anmeldung hat nicht geklappt. Versuche es noch einmal.",
    tooMany: "Zu viele Versuche. Warte eine Minute und versuche es dann noch einmal.",
    googleFailed: "Die Anmeldung mit Google hat nicht geklappt. Versuche es noch einmal.",
    googleInUse:
      "Dieses Google-Konto gehört schon zu einem anderen UtoTouren-Konto. Melde dich ab und mit Google an, um jenes Konto zu nutzen.",
    signedIn: "Du bist angemeldet.",
    toAccount: "Zum Konto",
  },

  account: {
    title: "Konto",
    metaDescription: "Dein UtoTouren-Konto: Passkeys, Google-Verknüpfung, Abmelden und Löschen.",
    loading: "Konto wird geladen…",
    passkeysHeading: "Passkeys",
    passkey: (date: string): string => `Passkey vom ${date}`,
    remove: "Entfernen",
    removePasskey: (date: string): string => `Passkey vom ${date} entfernen`,
    noPasskeys: "Du hast noch keinen Passkey.",
    addPasskey: "Passkey auf diesem Gerät hinzufügen",
    addPasskeyHint: "Dann meldest du dich auf diesem Gerät ohne QR-Code an.",
    googleHeading: "Google",
    googleLinked: "Dein Konto ist mit Google verknüpft.",
    googleNotLinked: "Dein Konto ist nicht mit Google verknüpft.",
    linkGoogle: "Google verknüpfen",
    unlinkGoogle: "Google trennen",
    lastMethod: "Deine einzige Anmeldemethode kannst du nicht entfernen. Füge zuerst eine andere hinzu.",
    signOut: "Abmelden",
    deleteHeading: "Konto löschen",
    deleteText:
      "Löscht dein Konto mit allem, was dazu gespeichert ist, und meldet dich auf allen Geräten ab. Den Passkey auf deinen Geräten kannst du danach in deinem Passwortmanager löschen.",
    deleteButton: "Konto löschen",
    deleteConfirm: "Wirklich löschen? Das lässt sich nicht rückgängig machen.",
    deleteConfirmButton: "Endgültig löschen",
    cancel: "Abbrechen",
    passkeyAdded: "Passkey hinzugefügt.",
    passkeyExists: "Auf diesem Gerät ist schon ein Passkey für dein Konto.",
    passkeyRemoved: "Passkey entfernt.",
    googleUnlinked: "Google getrennt.",
    failed: "Das hat nicht geklappt. Versuche es noch einmal.",
  },

  home: {
    loadFailedAll: "Die Touren konnten nicht geladen werden.",
    loadFailedYears: (years: string): string =>
      `Touren für ${years} konnten nicht geladen werden. Die übrigen Touren werden angezeigt.`,
    retry: "Erneut versuchen",
    loading: "Touren werden geladen…",
    loadingMore: "Weitere Touren werden geladen…",
    viewTabs: "Ansicht wählen",
    tableTab: "Tabelle",
    calendarTab: "Kalender",
    scrollToTop: "Nach oben",
  },

  results: {
    heading: "Touren",
    filterToggle: "Filter",
    activeCount: (n: number): string => `(${n} aktiv)`,
    loadingMoreYears: "Weitere Jahre werden geladen…",
    loadingShort: "Lädt…",
    shownLong: (visible: number, total: number): string => `${visible} von ${total} Touren angezeigt`,
    shownShort: (visible: number, total: number): string => `${visible} / ${total} Touren`,
    advanced: "Erweiterte Filter",
    advancedActive: (n: number): string => `${n} erweiterte Filter aktiv`,
    showPast: "Vergangene Touren anzeigen",
  },

  filters: {
    status: { label: "Status", reset: "Status-Filter zurücksetzen" },
    type: { label: "Typ", reset: "Typ-Filter zurücksetzen" },
    eventType: { label: "Anlass", reset: "Anlass-Filter zurücksetzen" },
    weekday: { label: "Wochentag", reset: "Wochentag-Filter zurücksetzen" },
    year: { label: "Jahr", reset: "Jahr-Filter zurücksetzen" },
    group: { label: "Gruppe", reset: "Gruppen-Filter zurücksetzen" },
    duration: { label: "Dauer (Tage)", reset: "Dauer-Filter zurücksetzen" },
    difficulty: { label: "Schwierigkeit", reset: "Schwierigkeits-Filter zurücksetzen" },
    leader: {
      label: "Leiter/in",
      reset: "Leiter/in-Filter zurücksetzen",
      placeholder: "Nach Name suchen…",
      notFound: "Keine Leiter/innen gefunden",
    },
    title: {
      label: "Titel",
      reset: "Titel-Filter zurücksetzen",
      placeholder: "Nach Titel suchen…",
      notFound: "Keine Titel gefunden",
    },
    remove: (item: string): string => `${item} entfernen`,
  },

  table: {
    label: "Tourenliste",
    columns: {
      status: "Status",
      type: "Typ",
      eventType: "Anlass",
      duration: "Dauer",
      difficulty: "Schwierigkeit",
      group: "Gruppe",
      title: "Titel",
      leader: "Leiter/in",
    },
    exportColumn: "Zum Kalender hinzufügen",
    expand: (title: string): string => `${title} aufklappen`,
    collapse: (title: string): string => `${title} zuklappen`,
    noTours: "Keine Touren gefunden.",
    noMatches: "Keine Touren für diese Filter.",
    resetFilters: "Filter zurücksetzen",
    showMore: (shown: number, total: number): string => `Mehr anzeigen (${shown} von ${total})`,
  },

  favorites: {
    /** Name of the star button; whether it's on is told by aria-pressed. */
    toggle: (title: string): string => `Favorit: ${title}`,
    /** Added to a calendar entry's name when the tour is a favorite. */
    marked: "Favorit",
    /** Visible text of the labeled star in the tour dialog. */
    label: "Favorit",
    /** Signed out: shown when the star is clicked, and in place of the list with only favorites on. */
    // The link starts the sentence: link + after.
    signInToSave: { link: "Melde dich an", after: ", um Favoriten zu speichern." },
    signInToSee: { link: "Melde dich an", after: ", um deine Favoriten zu sehen." },
    closeNotice: "Hinweis schliessen",
    loading: "Favoriten werden geladen…",
    saveFailed: "Der Favorit konnte nicht gespeichert werden. Versuche es noch einmal.",
    filterLabel: "Favoriten",
    filterReset: "Favoritenfilter zurücksetzen",
    onlyFavorites: (n: number): string => `Nur Favoriten (${n})`,
    empty: "Du hast noch keine Favoriten. Markiere Touren mit dem Stern.",
    /** Favorites exist, but all are past and past tours are hidden. Takes the labels of the advanced filters and the past-tours switch. */
    noUpcoming: (advanced: string, showPast: string): string =>
      `Du hast keine kommenden Favoriten. Vergangene siehst du mit «${showPast}» unter «${advanced}».`,
  },

  calendar: {
    regionLabel: "Tourkalender, navigierbar mit Pfeil-Tasten oder Wischgeste",
    openTour: (title: string, status: string): string => `Tour öffnen: ${title} (${status})`,
  },

  exportMenu: {
    buttonShort: "Kal.",
    buttonLong: "Kalender",
    buttonTitle: "Kalender-Export",
    loadingTitle: "Wird geladen…",
    buttonLabel: (button: string, title: string): string => `${button}: Export für ${title}`,
    buttonLoadingLabel: (button: string): string => `${button}: wird geladen…`,
    detailsLoading: "Tour-Details werden geladen…",
    googleTour: "Google Kalender: Tour",
    googleRegistration: "Google Kalender: Anmeldung",
    downloadIcs: "Als .ics herunterladen",
  },

  /** Text written into calendar entries (Google Calendar links and .ics files). */
  calendarEntry: {
    details: "Details",
    registration: "Anmeldung",
    registrationOpens: "Anmeldung öffnet",
    /** Headings for the tour's detail texts, in this order. The texts stay German. */
    detailHeadings: {
      route_details: "Route / Details",
      additional_info: "Zusatzinfo",
      equipment: "Ausrüstung",
      travel_route: "Reiseroute",
      accommodation: "Unterkunft / Verpflegung",
      costs: "Kosten",
    },
  },

  theme: {
    legend: "Darstellung",
    system: "Automatisch",
    light: "Hell",
    dark: "Dunkel",
  },

  footer: {
    tourTypesNav: "Tourenarten",
    privacy: "Datenschutz",
    legal: "Impressum",
    mcp: "MCP-Schnittstelle",
    github: "GitHub",
    releaseNotes: "Versionshinweise",
  },

  serverError: {
    title: "Etwas ist schiefgelaufen",
    text: "Die Seite konnte gerade nicht geladen werden. Versuche es in einem Moment nochmals.",
    retry: "Nochmals versuchen",
  },

  notFound: {
    title: "Seite nicht gefunden",
    text: "Diese Seite gibt es nicht. Vielleicht wurde sie verschoben, oder der Link ist falsch.",
    home: "Zum Tourenfinder",
  },

  tourTypePage: {
    heading: (name: string): string => `${name} der SAC-Sektion Uto`,
    count: (n: number): string => (n === 1 ? "1 ausgeschriebene Tour" : `${n} ausgeschriebene Touren`),
    openInFinder: "Im Tourenfinder weiter filtern",
    emptyBefore: (name: string): string =>
      `Zurzeit sind keine ${name} ausgeschrieben. Vergangene Touren findest du im `,
    emptyLink: "Tourenfinder",
    emptyAfter: ".",
    source: "Daten von sac-uto.ch, täglich aktualisiert. Anmeldung über den Link zur Tour auf sac-uto.ch.",
  },
};

export type Messages = typeof de;
