import { TourTitle } from "@/app/components/TourTitle";
import { StatusMark } from "@/app/components/StatusMark";
import { STATUS_LABELS, TOUR_TYPES } from "@/lib/constants";
import type { Tour } from "@/lib/types";
import { formatDuration, formatGroups, unknownIfEmpty } from "@/lib/utils";

const DATE_FORMAT = new Intl.DateTimeFormat("de-CH", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const TYPE_LABELS: ReadonlyMap<string, string> = new Map(TOUR_TYPES.map((t) => [t.value, t.label]));

function formatDate(startDate: string): string {
  const date = new Date(`${startDate}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? "Datum unbekannt" : DATE_FORMAT.format(date);
}

/**
 * Plain list of tours, rendered on the server without client JavaScript, for pages
 * meant to be read by people and search engines alike. On phones the extra columns
 * fold into a line below the title.
 */
export function TourListTable({ tours, showType }: { tours: Tour[]; showType: boolean }) {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-rock-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="hidden sm:table-header-group bg-rock-50 border-b border-rock-200 text-left text-rock-600">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Datum
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Tour
            </th>
            {showType && (
              <th scope="col" className="px-4 py-3 font-medium">
                Typ
              </th>
            )}
            <th scope="col" className="px-4 py-3 font-medium">
              Schwierigkeit
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Dauer
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Gruppe
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {tours.map((tour, i) => (
            <tr key={tour.detail_url ?? i} className="border-b border-rock-100 last:border-b-0 align-top">
              <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap text-rock-700">
                <time dateTime={tour.start_date}>{formatDate(tour.start_date)}</time>
              </td>
              <td className="px-4 py-3 text-rock-900">
                <span className="sm:hidden block text-xs text-rock-600 mb-0.5">
                  <time dateTime={tour.start_date}>{formatDate(tour.start_date)}</time>
                </span>
                <TourTitle title={tour.title} url={tour.detail_url} />
                <span className="sm:hidden block text-xs text-rock-600 mt-1">
                  {[
                    showType ? (TYPE_LABELS.get(tour.tour_type) ?? tour.tour_type) : null,
                    unknownIfEmpty(tour.difficulty),
                    formatDuration(tour.duration_days),
                    formatGroups(tour.group),
                    STATUS_LABELS[tour.status],
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </td>
              {showType && (
                <td className="hidden sm:table-cell px-4 py-3 text-rock-700">
                  {TYPE_LABELS.get(tour.tour_type) ?? unknownIfEmpty(tour.tour_type)}
                </td>
              )}
              <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap text-rock-700">
                {unknownIfEmpty(tour.difficulty)}
              </td>
              <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap text-rock-700">
                {formatDuration(tour.duration_days)}
              </td>
              <td className="hidden sm:table-cell px-4 py-3 text-rock-700">{formatGroups(tour.group)}</td>
              <td className="hidden sm:table-cell px-4 py-3 text-rock-700">
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <StatusMark status={tour.status} />
                  {STATUS_LABELS[tour.status]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
