// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SearchableFilterRow } from "./SearchableFilterRow";

function renderRow(items: string[], onItemsChange: (v: Set<string>) => void) {
  const props = {
    labelId: "leader-label",
    label: "Leitung",
    placeholder: "Leitung suchen",
    selected: new Set<string>(),
    onItemsChange,
    notFoundMessage: "Nichts gefunden",
    resetLabel: "Leitungs-Filter zurücksetzen",
    dropdownId: "leader-dropdown",
  };
  const view = render(<SearchableFilterRow {...props} items={items} />);
  return { ...view, rerenderWith: (next: string[]) => view.rerender(<SearchableFilterRow {...props} items={next} />) };
}

// Vitest globals are off, so Testing Library does not clean up the DOM by itself.
afterEach(cleanup);

describe("SearchableFilterRow", () => {
  it("selects the highlighted item with Enter", () => {
    const onItemsChange = vi.fn();
    renderRow(["Anna", "Barbara"], onItemsChange);
    const input = screen.getByPlaceholderText("Leitung suchen");
    fireEvent.change(input, { target: { value: "a" } });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onItemsChange).toHaveBeenCalledWith(new Set(["Anna"]));
  });

  it("doesn't select a missing item when the list shrank while one was highlighted", () => {
    const onItemsChange = vi.fn();
    const { rerenderWith } = renderRow(["Anna", "Barbara"], onItemsChange);
    const input = screen.getByPlaceholderText("Leitung suchen");
    fireEvent.change(input, { target: { value: "a" } });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" }); // highlight "Barbara" (index 1)

    rerenderWith(["Anna"]); // e.g. other filters changed the available leaders
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onItemsChange).not.toHaveBeenCalled();
  });
});
