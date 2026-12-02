// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Difficulty } from "./Difficulty";

afterEach(cleanup);

describe("Difficulty", () => {
  it("shows a hiking grade with its trail marking, named for screen readers", () => {
    const { container } = render(<Difficulty value="T3" />);
    expect(container.textContent).toBe("T3 (Bergwanderweg)");
    expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  it("names each kind of trail", () => {
    expect(render(<Difficulty value="T1" />).container.textContent).toBe("T1 (Wanderweg)");
    cleanup();
    expect(render(<Difficulty value="T5" />).container.textContent).toBe("T5 (Alpinwanderweg)");
  });

  it("shows other grades as plain text, without a marking", () => {
    const { container } = render(<Difficulty value="WS+" />);
    expect(container.textContent).toBe("WS+");
    expect(container.querySelector("svg")).toBeNull();
  });

  it("keeps the placeholder for an empty value", () => {
    const { container } = render(<Difficulty value="" />);
    expect(container.textContent).not.toBe("");
    expect(container.querySelector("svg")).toBeNull();
  });
});
