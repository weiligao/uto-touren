// @vitest-environment jsdom
import { FAVORITES_STORAGE_KEY } from "@/lib/favorites";
import type { Tour } from "@/lib/types";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const tour = (id: string | null, title = `Tour ${id}`): Tour => ({
  date: "Sa 10. Jan. 2027",
  start_date: "2027-01-10",
  duration_days: 1,
  tour_type: "Sk",
  difficulty: "WS",
  group: ["Alle"],
  title,
  leader: "Muster Max",
  status: "open",
  detail_url: id
    ? `https://sac-uto.ch/de/aktivitaeten/touren-und-kurse/?page=detail&selected_jahr=2027&touren_nummer=${id}`
    : null,
  isPast: false,
});

// The favorites store is module state: load a fresh copy for every test, after
// localStorage is set up.
async function loadButton() {
  vi.resetModules();
  return (await import("./FavoriteButton")).FavoriteButton;
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("FavoriteButton", () => {
  it("is a toggle button named after the tour, starting unpressed", async () => {
    const FavoriteButton = await loadButton();
    render(<FavoriteButton tour={tour("1", "Piz Palü")} />);

    expect(screen.getByRole("button", { name: "Favorit: Piz Palü" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("tells on hover that favorites stay in this browser, without adding to the spoken name", async () => {
    const FavoriteButton = await loadButton();
    render(<FavoriteButton tour={tour("1", "Piz Palü")} />);

    const button = screen.getByRole("button", { name: "Favorit: Piz Palü" });
    expect(button.querySelector("svg[aria-hidden='true'] > title")?.textContent).toBe(
      "Favoriten werden nur in diesem Browser gespeichert und nicht mit deinen anderen Geräten synchronisiert.",
    );
  });

  it("stores the tour number and updates every star of that tour", async () => {
    const FavoriteButton = await loadButton();
    const user = userEvent.setup();
    render(
      <>
        <FavoriteButton tour={tour("1", "A")} />
        <FavoriteButton tour={tour("1", "B")} />
        <FavoriteButton tour={tour("2", "C")} />
      </>,
    );

    await user.click(screen.getByRole("button", { name: "Favorit: A" }));
    expect(localStorage.getItem(FAVORITES_STORAGE_KEY)).toBe('["1"]');
    expect(screen.getByRole("button", { name: "Favorit: B" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Favorit: C" }).getAttribute("aria-pressed")).toBe("false");

    await user.click(screen.getByRole("button", { name: "Favorit: B" }));
    expect(localStorage.getItem(FAVORITES_STORAGE_KEY)).toBe("[]");
    expect(screen.getByRole("button", { name: "Favorit: A" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("shows stored favorites and ignores a broken entry", async () => {
    localStorage.setItem(FAVORITES_STORAGE_KEY, '["2"]');
    let FavoriteButton = await loadButton();
    render(<FavoriteButton tour={tour("2", "Stored")} />);
    expect(screen.getByRole("button", { name: "Favorit: Stored" }).getAttribute("aria-pressed")).toBe("true");
    cleanup();

    localStorage.setItem(FAVORITES_STORAGE_KEY, "{broken");
    FavoriteButton = await loadButton();
    render(<FavoriteButton tour={tour("2", "Stored")} />);
    expect(screen.getByRole("button", { name: "Favorit: Stored" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("follows changes made in another tab", async () => {
    const FavoriteButton = await loadButton();
    render(<FavoriteButton tour={tour("3", "Other tab")} />);

    localStorage.setItem(FAVORITES_STORAGE_KEY, '["3"]');
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: FAVORITES_STORAGE_KEY }));
    });
    expect(screen.getByRole("button", { name: "Favorit: Other tab" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("renders nothing for a tour without a detail page", async () => {
    const FavoriteButton = await loadButton();
    const { container } = render(<FavoriteButton tour={tour(null)} />);
    expect(container.innerHTML).toBe("");
  });
});
