// @vitest-environment jsdom
import type { Tour } from "@/lib/types";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { TableView } from "./TableView";

function tours(prefix: string, count: number): Tour[] {
  return Array.from({ length: count }, (_, i) => ({
    date: "",
    start_date: `2026-07-${String((i % 28) + 1).padStart(2, "0")}`,
    duration_days: 1,
    tour_type: "Ht",
    difficulty: "WS",
    group: ["Alle"],
    title: `${prefix} ${i}`,
    leader: "",
    status: "open",
    detail_url: `https://sac-uto.ch/de/?page=detail&touren_nummer=${prefix}${i}`,
    isPast: false,
  }));
}

beforeAll(() => {
  // jsdom has no ResizeObserver; the table uses it only for its scroll shadows.
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(cleanup);

describe("TableView paging", () => {
  it("starts again at the first page when the filtered tours change, even if their number doesn't", async () => {
    const user = userEvent.setup();
    const hochtouren = tours("Hochtour", 25);
    const { rerender } = render(<TableView tours={hochtouren} totalCount={50} onResetFilters={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Mehr anzeigen (20 von 25)" }));
    expect(screen.queryByRole("button", { name: /^Mehr anzeigen/ })).toBeNull(); // all 25 shown

    // Another filter with the same number of results (e.g. a different tour type).
    rerender(<TableView tours={tours("Skitour", 25)} totalCount={50} onResetFilters={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Mehr anzeigen (20 von 25)" })).toBeTruthy();
  });

  it("keeps the page when re-rendered with the same tours", async () => {
    const user = userEvent.setup();
    const hochtouren = tours("Hochtour", 25);
    const { rerender } = render(<TableView tours={hochtouren} totalCount={50} onResetFilters={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Mehr anzeigen (20 von 25)" }));
    rerender(<TableView tours={hochtouren} totalCount={50} onResetFilters={vi.fn()} />);

    expect(screen.queryByRole("button", { name: /^Mehr anzeigen/ })).toBeNull();
  });
});

describe("TableView page size", () => {
  it("shows and adds pageSize rows at a time", async () => {
    const user = userEvent.setup();
    render(<TableView tours={tours("Hochtour", 25)} totalCount={25} pageSize={10} />);

    await user.click(screen.getByRole("button", { name: "Mehr anzeigen (10 von 25)" }));

    expect(screen.getByRole("button", { name: "Mehr anzeigen (20 von 25)" })).toBeTruthy();
  });

  it("shows every tour without a 'Mehr anzeigen' button when they all fit", () => {
    render(<TableView tours={tours("Hochtour", 25)} totalCount={25} pageSize={25} />);

    expect(screen.queryByRole("button", { name: /^Mehr anzeigen/ })).toBeNull();
    expect(screen.getAllByRole("link", { name: /^Hochtour / })).toHaveLength(25);
  });
});

describe("TableView without filters", () => {
  it("offers no reset button when no reset handler is given", () => {
    render(<TableView tours={[]} totalCount={5} />);

    expect(screen.getByText("Keine Touren für diese Filter.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Filter zurücksetzen" })).toBeNull();
  });
});

describe("TableView type column", () => {
  /** Header labels, and the number of cells in the first tour row. */
  function layout() {
    const headers = screen.getAllByRole("columnheader").map((th) => th.textContent);
    const firstRow = screen.getAllByRole("row").find((row) => row.querySelector("td a"));
    return { headers, cells: firstRow?.querySelectorAll("td").length ?? 0 };
  }

  it("shows the type by default", () => {
    render(<TableView tours={tours("Hochtour", 3)} totalCount={3} />);

    const { headers, cells } = layout();
    expect(headers).toContain("Tourenart");
    expect(cells).toBe(headers.length + 1); // + the phone-only expand cell
  });

  it("leaves out the type column, its header and the phone detail entry when asked", () => {
    const { container } = render(<TableView tours={tours("Hochtour", 3)} totalCount={3} showType={false} />);

    const { headers, cells } = layout();
    expect(headers).not.toContain("Tourenart");
    expect(cells).toBe(headers.length + 1);
    expect([...container.querySelectorAll("dt")].map((dt) => dt.textContent)).not.toContain("Tourenart");
  });
});
