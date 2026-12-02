import { de, type Messages } from "./de";
import type { Locale } from "./locale";

export { DEFAULT_LOCALE, type Locale } from "./locale";
export type { Messages } from "./de";

const MESSAGES: Record<Locale, Messages> = { de };

/** The UI text for a locale. */
export function getMessages(locale: Locale): Messages {
  return MESSAGES[locale];
}

/** The value, or the locale's "unknown" when it is empty. */
export function orUnknown(messages: Messages, value: string): string {
  return value || messages.common.unknown;
}

/** Group names joined for display, or "unknown" when there are none. */
export function formatGroups(messages: Messages, groups: readonly string[]): string {
  return orUnknown(messages, groups.map(messages.data.group).join(", "));
}

/** "Mittwoch, 9. Dezember 2026" for a date group header, or "unknown date". */
export function formatLongDate(messages: Messages, date: Date | null): string {
  if (!date) {
    return messages.common.unknownDate;
  }
  return new Intl.DateTimeFormat(messages.intlLocale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}
