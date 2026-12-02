/**
 * Filter state <-> URL query string, for shareable filter links.
 *
 * Parameter names and order are part of the public URL format: changing them breaks
 * links people have already shared.
 */
import { YEARS } from "@/lib/constants";
import type { TourStatus } from "@/lib/types";
import { decodeList, encodeList } from "@/lib/url-list";

export type ViewMode = "table" | "calendar";

export interface FilterValues {
  years: Set<string>;
  tourTypes: Set<string>;
  statuses: Set<TourStatus>;
  weekdays: Set<number>;
  durations: Set<number>;
  difficulties: Set<string>;
  eventTypes: Set<string>;
  groups: Set<string>;
  leaders: Set<string>;
  titles: Set<string>;
  showPastTours: boolean;
  view: ViewMode;
}

/** Anything with a URLSearchParams-style get(), e.g. Next's ReadonlyURLSearchParams. */
interface ParamReader {
  get(name: string): string | null;
}

const STATUSES: ReadonlySet<string> = new Set<TourStatus>(["open", "full_or_cancelled", "not_yet_open", "unknown"]);
const KNOWN_YEARS: ReadonlySet<string> = new Set(YEARS);

function stringSet(params: ParamReader, name: string): Set<string> {
  return new Set(decodeList(params.get(name)));
}

/** Comma-separated integers; anything that isn't one is dropped. */
function numberSet(params: ParamReader, name: string): Set<number> {
  const raw = params.get(name);
  if (!raw) {
    return new Set();
  }
  return new Set(raw.split(",").map(Number).filter(Number.isInteger));
}

/** Read filter values from a URL. Unknown years and statuses are ignored. */
export function parseFilters(params: ParamReader): FilterValues {
  const years = stringSet(params, "years");
  return {
    // A link with any unknown year falls back to "all years", as before.
    years: [...years].every((y) => KNOWN_YEARS.has(y)) ? years : new Set(),
    tourTypes: stringSet(params, "types"),
    statuses: new Set([...stringSet(params, "statuses")].filter((s): s is TourStatus => STATUSES.has(s))),
    weekdays: numberSet(params, "weekdays"),
    durations: numberSet(params, "durations"),
    difficulties: stringSet(params, "difficulties"),
    eventTypes: stringSet(params, "eventTypes"),
    groups: stringSet(params, "groups"),
    leaders: stringSet(params, "leaders"),
    titles: stringSet(params, "titles"),
    showPastTours: params.get("showPast") === "true",
    view: params.get("view") === "calendar" ? "calendar" : "table",
  };
}

/** Write filter values as URL parameters, leaving out everything at its default. */
export function serializeFilters(values: FilterValues): URLSearchParams {
  const params = new URLSearchParams();
  const setList = (name: string, set: Set<string>) => {
    if (set.size > 0) {
      params.set(name, encodeList(set));
    }
  };
  const setNumbers = (name: string, set: Set<number>) => {
    if (set.size > 0) {
      params.set(name, [...set].join(","));
    }
  };
  setList("years", values.years);
  setList("types", values.tourTypes);
  if (values.view !== "table") {
    params.set("view", values.view);
  }
  setList("statuses", values.statuses);
  setNumbers("weekdays", values.weekdays);
  setNumbers("durations", values.durations);
  setList("difficulties", values.difficulties);
  setList("eventTypes", values.eventTypes);
  setList("groups", values.groups);
  setList("leaders", values.leaders);
  setList("titles", values.titles);
  if (values.showPastTours) {
    params.set("showPast", "true");
  }
  return params;
}
