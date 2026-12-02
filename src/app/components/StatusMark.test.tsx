// @vitest-environment jsdom
import type { TourStatus } from "@/lib/types";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StatusMark } from "./StatusMark";

const STATUSES: TourStatus[] = ["open", "full_or_cancelled", "not_yet_open", "unknown"];

afterEach(cleanup);

describe("StatusMark", () => {
  // Statuses that share a colour (not yet open, unknown) are told apart by shape alone,
  // and the marks render as small as 8 px. So compare what kind of shape each one is
  // (filled dot, outlined ring, number of strokes), not just its markup: a dashed ring
  // and a solid ring differ in markup but look the same at that size.
  it("gives every status a different kind of shape, so colour isn't the only cue", () => {
    const kinds = STATUSES.map((status) => {
      const { container } = render(<StatusMark status={status} />);
      const kind = [...(container.querySelector("svg")?.children ?? [])]
        .map((el) => {
          if (el.tagName === "circle") {
            return el.getAttribute("fill") === "none" ? "ring" : "dot";
          }
          const strokes = (el.getAttribute("d") ?? "").match(/M/gi)?.length ?? 0;
          return `${strokes} stroke(s)`;
        })
        .join("+");
      cleanup();
      return kind;
    });
    expect(new Set(kinds).size).toBe(STATUSES.length);
  });

  it("uses no dash patterns, which blur into solid lines at small sizes", () => {
    for (const status of STATUSES) {
      const { container } = render(<StatusMark status={status} />);
      expect(container.querySelector("[stroke-dasharray]")).toBeNull();
      cleanup();
    }
  });

  it("is hidden from assistive technology unless labelled", () => {
    const { container } = render(<StatusMark status="open" />);
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("names the status when labelled", () => {
    render(<StatusMark status="full_or_cancelled" labelled />);
    expect(screen.getByRole("img", { name: "Voll oder Abgesagt" })).toBeTruthy();
  });

  it("shows the status as a hover tooltip when labelled, named from the same title only once", () => {
    const { container } = render(<StatusMark status="not_yet_open" labelled />);
    const svg = container.querySelector("svg");
    expect(svg?.querySelector("title")?.textContent).toBe("Nicht offen");
    expect(screen.getByRole("img", { name: "Nicht offen" })).toBe(svg);
    expect(svg?.hasAttribute("aria-label")).toBe(false);
  });

  it("can show the tooltip while staying hidden from screen readers", () => {
    const { container } = render(<StatusMark status="open" tooltip />);
    const svg = container.querySelector("svg");
    expect(svg?.querySelector("title")?.textContent).toBe("Offen");
    expect(svg?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("has no tooltip by default, next to visible status text", () => {
    const { container } = render(<StatusMark status="open" />);
    expect(container.querySelector("title")).toBeNull();
  });
});
