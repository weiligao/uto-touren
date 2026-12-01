// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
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
  };
  const view = render(<SearchableFilterRow {...props} items={items} />);
  return { ...view, rerenderWith: (next: string[]) => view.rerender(<SearchableFilterRow {...props} items={next} />) };
}

// Vitest globals are off, so Testing Library does not clean up the DOM by itself.
afterEach(cleanup);

// jsdom doesn't implement scrollIntoView, which keeps the highlighted option visible.
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

// user-event sends keys to whichever element really has focus, like a browser does;
// fireEvent would send them to the input even after focus had moved elsewhere.
describe("SearchableFilterRow keyboard", () => {
  it("moves through several options with the arrow keys and selects with Enter", async () => {
    const user = userEvent.setup();
    const onItemsChange = vi.fn();
    renderRow(["Anna", "Barbara", "Carla"], onItemsChange);

    await user.type(screen.getByRole("combobox"), "a");
    await user.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}{ArrowUp}{Enter}");

    expect(onItemsChange).toHaveBeenCalledWith(new Set(["Barbara"]));
  });

  it("keeps focus in the input and points aria-activedescendant at the highlighted option", async () => {
    const user = userEvent.setup();
    renderRow(["Anna", "Barbara"], vi.fn());
    const input = screen.getByRole("combobox");

    await user.type(input, "a");
    expect(input.hasAttribute("aria-activedescendant")).toBe(false);
    await user.keyboard("{ArrowDown}{ArrowDown}");

    expect(document.activeElement).toBe(input);
    const active = screen.getByRole("option", { name: "Barbara" });
    expect(input.getAttribute("aria-activedescendant")).toBe(active.id);
    expect(active.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("option", { name: "Anna" }).getAttribute("aria-selected")).toBe("false");
  });

  it("closes the list when Tab moves focus away", async () => {
    const user = userEvent.setup();
    renderRow(["Anna", "Barbara"], vi.fn());

    await user.type(screen.getByRole("combobox"), "a");
    await user.keyboard("{ArrowDown}");
    await user.tab();

    expect(screen.queryByRole("listbox")).toBeNull();
    expect(screen.getByRole("combobox").getAttribute("aria-expanded")).toBe("false");
  });

  it("closes the list and clears the search with Escape", async () => {
    const user = userEvent.setup();
    renderRow(["Anna", "Barbara"], vi.fn());
    const input = screen.getByRole("combobox");

    await user.type(input, "a");
    await user.keyboard("{ArrowDown}{Escape}");

    expect(screen.queryByRole("listbox")).toBeNull();
    expect((input as HTMLInputElement).value).toBe("");
    expect(document.activeElement).toBe(input);
  });

  it("selects a clicked option and keeps focus in the input for the next search", async () => {
    const user = userEvent.setup();
    const onItemsChange = vi.fn();
    renderRow(["Anna", "Barbara"], onItemsChange);
    const input = screen.getByRole("combobox");

    await user.type(input, "bar");
    await user.click(screen.getByRole("option", { name: "Barbara" }));

    expect(onItemsChange).toHaveBeenCalledWith(new Set(["Barbara"]));
    expect((input as HTMLInputElement).value).toBe("");
    expect(document.activeElement).toBe(input);
  });

  it("announces when nothing matches", async () => {
    const user = userEvent.setup();
    renderRow(["Anna"], vi.fn());

    await user.type(screen.getByRole("combobox"), "xyz");

    expect(screen.getByRole("status").textContent).toBe("Nichts gefunden");
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("doesn't select a missing item when the list shrank while one was highlighted", async () => {
    const user = userEvent.setup();
    const onItemsChange = vi.fn();
    const { rerenderWith } = renderRow(["Anna", "Barbara"], onItemsChange);

    await user.type(screen.getByRole("combobox"), "a");
    await user.keyboard("{ArrowDown}{ArrowDown}"); // highlight "Barbara" (index 1)
    rerenderWith(["Anna"]); // e.g. other filters changed the available leaders
    await user.keyboard("{Enter}");

    expect(onItemsChange).not.toHaveBeenCalled();
  });
});
