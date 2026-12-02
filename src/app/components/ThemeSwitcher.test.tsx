// @vitest-environment jsdom
import { THEME_STORAGE_KEY } from "@/lib/theme";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { ThemeSwitcher } from "./ThemeSwitcher";

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.theme;
  localStorage.clear();
});

describe("ThemeSwitcher", () => {
  it("is a labelled group of three radio buttons, starting at Automatisch", () => {
    render(<ThemeSwitcher />);

    expect(screen.getByRole("group", { name: "Darstellung" })).toBeTruthy();
    expect(screen.getAllByRole("radio").map((r) => r.closest("label")?.textContent)).toEqual([
      "Automatisch",
      "Hell",
      "Dunkel",
    ]);
    expect(screen.getByRole("radio", { name: "Automatisch" })).toHaveProperty("checked", true);
  });

  it("shows a choice the head script already applied", () => {
    document.documentElement.dataset.theme = "dark";
    render(<ThemeSwitcher />);

    expect(screen.getByRole("radio", { name: "Dunkel" })).toHaveProperty("checked", true);
  });

  it("applies and stores Hell or Dunkel, and clears both again for Automatisch", async () => {
    const user = userEvent.setup();
    render(<ThemeSwitcher />);

    await user.click(screen.getByRole("radio", { name: "Dunkel" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(screen.getByRole("radio", { name: "Dunkel" })).toHaveProperty("checked", true);

    await user.click(screen.getByRole("radio", { name: "Hell" }));
    expect(document.documentElement.dataset.theme).toBe("light");
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("light");

    await user.click(screen.getByRole("radio", { name: "Automatisch" }));
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });
});
