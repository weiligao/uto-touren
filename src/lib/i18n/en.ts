import type { Messages } from "./de";
import type { TourStatus } from "@/lib/types";

/**
 * US English UI text. Same shape as the German dictionary (`Messages`), so a missing
 * string fails the type check.
 *
 * SAC's fixed vocabulary is translated by code or value; anything unknown falls back to
 * SAC's German original. Free text from SAC (titles, leader names, details) and
 * difficulty grades (WS, T3, 5a) stay as they are.
 */

const TOUR_TYPES: Record<string, { label: string; short: string }> = {
  Ak: { label: "Alpine climbing", short: "Alpine climbing" },
  Aw: { label: "Alpine hike (T4–T6)", short: "Alpine hike" },
  Aa: { label: "Other events", short: "Other events" },
  Ek: { label: "Ice climbing", short: "Ice climbing" },
  Ht: { label: "High alpine tour", short: "High alpine tour" },
  It: { label: "Inclusive tour", short: "Inclusive tour" },
  JX: { label: "Youth – other events", short: "Youth – other" },
  JB: { label: "Youth – bouldering", short: "Youth – bouldering" },
  JE: { label: "Youth – ice climbing", short: "Youth – ice climbing" },
  JH: { label: "Youth – high alpine tour", short: "Youth – high alpine" },
  JK: { label: "Youth – climbing", short: "Youth – climbing" },
  JS: { label: "Youth – ski tour", short: "Youth – ski tour" },
  Ks: { label: "Via ferrata tour", short: "Via ferrata" },
  Mb: { label: "Mountain bike tour", short: "Mountain bike" },
  Ss: { label: "Snowshoe tour", short: "Snowshoe tour" },
  Sk: { label: "Ski tour", short: "Ski tour" },
  Sb: { label: "Snowboard tour", short: "Snowboard tour" },
  Sp: { label: "Sport climbing", short: "Sport climbing" },
  Tr: { label: "Trail run", short: "Trail run" },
  Wa: { label: "Hike (T1–T3)", short: "Hike" },
};

/** SAC's group names as they appear in the tour data. */
const GROUPS: Record<string, string> = {
  Alle: "All",
  Jugend: "Youth",
  "Jung-Alpinist/innen": "Young alpinists",
  "Alpinist/innen": "Alpinists",
  "Senior/innen": "Seniors",
};

const EVENT_TYPES: Record<string, string> = { Tour: "Tour", Kurs: "Course" };

const STATUS: Record<TourStatus, string> = {
  open: "Open",
  full_or_cancelled: "Full/Canceled",
  not_yet_open: "Not yet open",
  unknown: "Unknown",
};

const STATUS_SPOKEN: Record<TourStatus, string> = {
  open: "Open",
  full_or_cancelled: "Full or canceled",
  not_yet_open: "Not yet open",
  unknown: "Unknown",
};

const TOUR_TYPE_PAGES: Record<string, { name: string; intro: string }> = {
  "alpine-hikes": {
    name: "Alpine hikes",
    intro: "Upcoming alpine hikes of SAC Section Uto in demanding terrain (T4 to T6).",
  },
  "ice-climbing-tours": { name: "Ice climbing tours", intro: "Upcoming ice climbing tours of SAC Section Uto." },
  "high-alpine-tours": {
    name: "High alpine tours",
    intro: "Upcoming high alpine tours of SAC Section Uto on glaciers, firn and rock.",
  },
  "youth-tours": {
    name: "Youth tours",
    intro:
      "Upcoming tours and events of SAC Section Uto's youth group: ski tours, high alpine tours, climbing, bouldering and more.",
  },
  "via-ferrata-tours": { name: "Via ferrata tours", intro: "Upcoming via ferrata tours of SAC Section Uto." },
  "climbing-tours": {
    name: "Climbing tours",
    intro: "Upcoming climbing events of SAC Section Uto: sport climbing and alpine climbing.",
  },
  "mountain-bike-tours": { name: "Mountain bike tours", intro: "Upcoming mountain bike tours of SAC Section Uto." },
  "snowshoe-tours": { name: "Snowshoe tours", intro: "Upcoming snowshoe tours of SAC Section Uto." },
  "ski-tours": {
    name: "Ski tours",
    intro: "Upcoming ski tours of SAC Section Uto, from day trips to multi-day high alpine tours on skis.",
  },
  "snowboard-tours": { name: "Snowboard tours", intro: "Upcoming snowboard tours of SAC Section Uto." },
  "trail-runs": { name: "Trail runs", intro: "Upcoming trail runs of SAC Section Uto." },
  hikes: {
    name: "Hikes",
    intro: "Upcoming hikes of SAC Section Uto on mountain trails of difficulty T1 to T3.",
  },
};

export const en: Messages = {
  intlLocale: "en-US",

  meta: {
    ogLocale: "en_US",
    ogImage: "/og-image-en.png",
    previewSubtitle: "of SAC Section Uto",
    previewAlt: "Tour type of SAC Section Uto on UtoTouren",
    siteTitle: "UtoTouren – Tour program of SAC Section Uto",
    siteDescription:
      "Tour program of SAC Section Uto: search tours and courses, filter by year, type and group, and export them to Google Calendar or as an .ics file.",
    shareDescription:
      "Tour program of SAC Section Uto: search and filter tours and courses, and export them to Google Calendar or as .ics.",
    appDescription:
      "Search and filter tours and courses of SAC Section Uto, and export them to Google Calendar or as an .ics file.",
    keywords: [
      "SAC Uto",
      "SAC Section Uto",
      "Swiss Alpine Club",
      "tours",
      "mountaineering",
      "high alpine tour",
      "ski tour",
      "climbing",
      "hiking",
      "Alps",
      "calendar",
      "Google Calendar",
      "ics",
    ],
    tourTypeDescription: (intro) => `${intro} With dates, difficulty and status, to filter and add to your calendar.`,
  },

  common: {
    unknown: "Unknown",
    unknownDate: "Date unknown",
    opensInNewTab: " (opens in a new tab)",
    close: "Close",
    skipToContent: "Skip to main content",
  },

  data: {
    tourType: (code) => TOUR_TYPES[code]?.label ?? code,
    tourTypeShort: (code) => TOUR_TYPES[code]?.short ?? code,
    group: (value) => GROUPS[value] ?? value,
    eventType: (value) => EVENT_TYPES[value] ?? value,
    status: STATUS,
    statusSpoken: STATUS_SPOKEN,
    duration: (days) => (days === 1 ? "1 day" : `${days} days`),
    weekdays: [
      { key: 1, short: "Mon", long: "Monday" },
      { key: 2, short: "Tue", long: "Tuesday" },
      { key: 3, short: "Wed", long: "Wednesday" },
      { key: 4, short: "Thu", long: "Thursday" },
      { key: 5, short: "Fri", long: "Friday" },
      { key: 6, short: "Sat", long: "Saturday" },
      { key: 0, short: "Sun", long: "Sunday" },
    ],
    tourTypePage: (slug) => TOUR_TYPE_PAGES[slug] ?? { name: slug, intro: "" },
  },

  languageSwitch: {
    name: "Deutsch",
    lang: "de",
  },

  languageSuggestion: {
    label: "Language",
    text: "This page is also available in English.",
    switch: "Show in English",
    dismiss: "Don't show again",
  },

  germanOnly: {
    note: "This page is available in German only. The German text applies.",
  },

  header: {
    homeLinkLabel: "UtoTouren – Home",
    tagline: "Find and filter tours and courses of SAC Section Uto, and add them to your calendar",
    backToHome: "Back to UtoTouren",
    signIn: "Sign in",
    account: "Account",
  },

  auth: {
    title: "Sign in",
    metaDescription: "Sign in to UtoTouren with a passkey or with Google.",
    intro: "With an account, your favorites are saved and you see them on all your devices.",
    passkeySignIn: "Sign in with a passkey",
    passkeyHint:
      "A passkey replaces the password: you sign in with face recognition, a fingerprint or your device's PIN.",
    newHere: "No account yet?",
    passkeyCreate: "Create an account with a passkey",
    or: "or",
    google: "Sign in with Google",
    googleHint: "Google tells us only an ID number, not your name and not your email address.",
    whatIsPasskey: "What is a passkey?",
    whatIsPasskeyText: [
      "A passkey is a key your device creates for UtoTouren and keeps safe. Your iCloud Keychain, Google Password Manager or your password manager copies it to your other devices.",
      "On a computer that doesn't have your passkey, the browser shows a QR code: scan it with the phone that has the passkey.",
      "We receive only a public key, never your face or fingerprint data.",
    ],
    noPasskeySupport: "This browser doesn't support passkeys. You can sign in with Google.",
    working: "One moment…",
    canceled: "Canceled. Try again if you like.",
    failed: "Signing in didn't work. Please try again.",
    tooMany: "Too many attempts. Wait a minute, then try again.",
    googleFailed: "Signing in with Google didn't work. Please try again.",
    googleInUse:
      "This Google account already belongs to another UtoTouren account. Sign out and sign in with Google to use that account.",
    signedIn: "You're signed in.",
    toAccount: "Go to your account",
  },

  account: {
    title: "Account",
    metaDescription: "Your UtoTouren account: passkeys, Google link, signing out and deleting it.",
    loading: "Loading your account…",
    passkeysHeading: "Passkeys",
    passkey: (date: string): string => `Passkey from ${date}`,
    remove: "Remove",
    removePasskey: (date: string): string => `Remove passkey from ${date}`,
    noPasskeys: "You don't have a passkey yet.",
    addPasskey: "Add a passkey on this device",
    addPasskeyHint: "Then you sign in on this device without a QR code.",
    googleHeading: "Google",
    googleLinked: "Your account is linked to Google.",
    googleNotLinked: "Your account isn't linked to Google.",
    linkGoogle: "Link Google",
    unlinkGoogle: "Unlink Google",
    lastMethod: "You can't remove your only sign-in method. Add another one first.",
    signOut: "Sign out",
    deleteHeading: "Delete account",
    deleteText:
      "Deletes your account with everything saved for it, and signs you out on every device. You can then delete the passkey on your devices in your password manager.",
    deleteButton: "Delete account",
    deleteConfirm: "Really delete it? This can't be undone.",
    deleteConfirmButton: "Delete for good",
    cancel: "Cancel",
    passkeyAdded: "Passkey added.",
    passkeyExists: "This device already has a passkey for your account.",
    passkeyRemoved: "Passkey removed.",
    googleUnlinked: "Google unlinked.",
    failed: "That didn't work. Please try again.",
  },

  home: {
    loadFailedAll: "The tours couldn't be loaded.",
    loadFailedYears: (years) => `Tours for ${years} couldn't be loaded. The other tours are shown.`,
    retry: "Try again",
    loading: "Loading tours…",
    loadingMore: "Loading more tours…",
    viewTabs: "Choose a view",
    tableTab: "Table",
    calendarTab: "Calendar",
    scrollToTop: "Back to top",
  },

  results: {
    heading: "Tours",
    filterToggle: "Filters",
    activeCount: (n) => `(${n} active)`,
    loadingMoreYears: "Loading more years…",
    loadingShort: "Loading…",
    shownLong: (visible, total) => `${visible} of ${total} tours shown`,
    shownShort: (visible, total) => `${visible} / ${total} tours`,
    advanced: "More filters",
    advancedActive: (n) => (n === 1 ? "1 more filter active" : `${n} more filters active`),
    showPast: "Show past tours",
  },

  filters: {
    status: { label: "Status", reset: "Reset status filter" },
    type: { label: "Type", reset: "Reset type filter" },
    eventType: { label: "Event", reset: "Reset event filter" },
    weekday: { label: "Weekday", reset: "Reset weekday filter" },
    year: { label: "Year", reset: "Reset year filter" },
    group: { label: "Group", reset: "Reset group filter" },
    duration: { label: "Duration (days)", reset: "Reset duration filter" },
    difficulty: { label: "Difficulty", reset: "Reset difficulty filter" },
    leader: {
      label: "Leader",
      reset: "Reset leader filter",
      placeholder: "Search by name…",
      notFound: "No leaders found",
    },
    title: {
      label: "Title",
      reset: "Reset title filter",
      placeholder: "Search by title…",
      notFound: "No titles found",
    },
    remove: (item) => `Remove ${item}`,
  },

  table: {
    label: "Tour list",
    columns: {
      status: "Status",
      type: "Type",
      eventType: "Event",
      duration: "Duration",
      difficulty: "Difficulty",
      group: "Group",
      title: "Title",
      leader: "Leader",
    },
    exportColumn: "Add to calendar",
    expand: (title) => `Expand ${title}`,
    collapse: (title) => `Collapse ${title}`,
    noTours: "No tours found.",
    noMatches: "No tours match these filters.",
    resetFilters: "Reset filters",
    showMore: (shown, total) => `Show more (${shown} of ${total})`,
  },

  favorites: {
    toggle: (title) => `Favorite: ${title}`,
    marked: "favorite",
    label: "Favorite",
    // The link starts the sentence: link + after.
    signInToSave: { link: "Sign in", after: " to save favorites." },
    signInToSee: { link: "Sign in", after: " to see your favorites." },
    closeNotice: "Close notice",
    loading: "Loading favorites…",
    saveFailed: "The favorite couldn't be saved. Please try again.",
    filterLabel: "Favorites",
    filterReset: "Reset favorites filter",
    onlyFavorites: (n) => `Favorites only (${n})`,
    empty: "You have no favorites yet. Mark tours with the star.",
    noUpcoming: (advanced, showPast) =>
      `You have no upcoming favorites. To see past ones, turn on “${showPast}” under “${advanced}”.`,
  },

  calendar: {
    regionLabel: "Tour calendar, navigable with arrow keys or by swiping",
    openTour: (title, status) => `Open tour: ${title} (${status})`,
  },

  exportMenu: {
    buttonShort: "Cal.",
    buttonLong: "Calendar",
    buttonTitle: "Calendar export",
    loadingTitle: "Loading…",
    buttonLabel: (button, title) => `${button}: export ${title}`,
    buttonLoadingLabel: (button) => `${button}: loading…`,
    detailsLoading: "Loading tour details…",
    googleTour: "Google Calendar: tour",
    googleRegistration: "Google Calendar: registration",
    downloadIcs: "Download .ics file",
  },

  calendarEntry: {
    details: "Details",
    registration: "Registration",
    registrationOpens: "Registration opens",
    detailHeadings: {
      route_details: "Route / details",
      additional_info: "Additional information",
      equipment: "Equipment",
      travel_route: "Travel",
      accommodation: "Accommodation / meals",
      costs: "Costs",
    },
  },

  theme: {
    legend: "Appearance",
    system: "Automatic",
    light: "Light",
    dark: "Dark",
  },

  footer: {
    tourTypesNav: "Tour types",
    privacy: "Privacy policy (in German)",
    legal: "Legal notice (in German)",
    mcp: "MCP interface",
    github: "GitHub",
    releaseNotes: "Release notes",
  },

  notFound: {
    title: "Page not found",
    text: "This page doesn't exist. It may have moved, or the link is wrong.",
    home: "Go to the tour finder",
  },

  tourTypePage: {
    heading: (name) => `${name} of SAC Section Uto`,
    count: (n) => (n === 1 ? "1 upcoming tour" : `${n} upcoming tours`),
    openInFinder: "Refine in the tour finder",
    emptyBefore: (name) => `There are no upcoming ${name.toLowerCase()} right now. Find past tours in the `,
    emptyLink: "tour finder",
    emptyAfter: ".",
    source: "Data from sac-uto.ch, updated daily. Register through the tour's link on sac-uto.ch.",
  },
};
