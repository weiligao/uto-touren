/**
 * Every registration status of a tour, in display order (filter chips, MCP reference
 * data). The single source for the TourStatus type and for validating stored or
 * user-supplied values.
 */
export const TOUR_STATUSES = ["open", "not_yet_open", "full_or_cancelled", "unknown"] as const;

export type TourStatus = (typeof TOUR_STATUSES)[number];

const TOUR_STATUS_SET: ReadonlySet<string> = new Set(TOUR_STATUSES);

/** Whether a value (e.g. from the URL or Redis) is a known tour status. */
export function isTourStatus(value: unknown): value is TourStatus {
  return typeof value === "string" && TOUR_STATUS_SET.has(value);
}

export interface Tour {
  date: string;
  start_date: string;
  duration_days: number;
  tour_type: string;
  difficulty: string;
  group: string[];
  title: string;
  leader: string;
  status: TourStatus;
  detail_url: string | null;
  isPast: boolean;
}

/** Shape of the /api/tour-detail response. */
export interface TourDetail {
  route_details: string | null;
  additional_info: string | null;
  equipment: string | null;
  travel_route: string | null;
  accommodation: string | null;
  costs: string | null;
  registration_start: string | null;
}
