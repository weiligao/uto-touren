import { TourTitle } from "@/app/components/TourTitle";
import { STATUS_COLORS, STATUS_LABELS, TOUR_TYPES } from "@/lib/constants";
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
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="hidden sm:table-header-group bg-gray-50 border-b border-gray-200 text-left text-gray-600">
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
            <tr key={tour.detail_url ?? i} className="border-b border-gray-100 last:border-b-0 align-top">
              <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap text-gray-700">
                <time dateTime={tour.start_date}>{formatDate(tour.start_date)}</time>
              </td>
              <td className="px-4 py-3 text-gray-900">
                <span className="sm:hidden block text-xs text-gray-600 mb-0.5">
                  <time dateTime={tour.start_date}>{formatDate(tour.start_date)}</time>
                </span>
                <TourTitle title={tour.title} url={tour.detail_url} />
                <span className="sm:hidden block text-xs text-gray-600 mt-1">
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
                <td className="hidden sm:table-cell px-4 py-3 text-gray-700">
                  {TYPE_LABELS.get(tour.tour_type) ?? unknownIfEmpty(tour.tour_type)}
                </td>
              )}
              <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap text-gray-700">
                {unknownIfEmpty(tour.difficulty)}
              </td>
              <td className="hidden sm:table-cell px-4 py-3 whitespace-nowrap text-gray-700">
                {formatDuration(tour.duration_days)}
              </td>
              <td className="hidden sm:table-cell px-4 py-3 text-gray-700">{formatGroups(tour.group)}</td>
              <td className="hidden sm:table-cell px-4 py-3 text-gray-700">
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className={`inline-block h-2.5 w-2.5 rounded-full ${STATUS_COLORS[tour.status]}`}
                  />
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
