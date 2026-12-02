// @vitest-environment jsdom
import type { TourStatus } from "@/lib/types";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StatusMark } from "./StatusMark";

const STATUSES: TourStatus[] = ["open", "full_or_cancelled", "not_yet_open", "unknown"];

afterEach(cleanup);

describe("StatusMark", () => {
  it("draws a different shape for every status, so colour isn't the only cue", () => {
    const shapes = STATUSES.map((status) => {
      const { container } = render(<StatusMark status={status} />);
      const markup = container.querySelector("svg")?.innerHTML ?? "";
      cleanup();
      return markup;
    });
    expect(new Set(shapes).size).toBe(STATUSES.length);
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
});
