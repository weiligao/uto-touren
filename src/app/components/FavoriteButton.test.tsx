// @vitest-environment jsdom
import type { Tour } from "@/lib/types";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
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

/** A fake server: signed in or not, with the account's favorites. */
function server({
  signedIn,
  favorites = [] as string[],
  save = 200,
}: {
  signedIn: boolean;
  favorites?: string[];
  save?: number;
}) {
  const stored = new Set(favorites);
  const calls: string[] = [];
  const fetchMock = vi.fn((input: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    calls.push(`${method} ${input}`);
    const reply = (body: unknown, status = 200) => Promise.resolve(Response.json(body, { status }));
    if (input === "/api/account") {
      return reply(signedIn ? { signedIn: true, passkeys: [], google: true } : { signedIn: false });
    }
    if (input === "/api/favorites" && method === "GET") {
      return reply({ favorites: [...stored] });
    }
    if (input === "/api/favorites" && method === "POST") {
      const { tourNumbers } = JSON.parse(String(init?.body)) as { tourNumbers: string[] };
      tourNumbers.forEach((id) => stored.add(id));
      return reply({ favorites: [...stored] });
    }
    const id = input.replace("/api/favorites/", "");
    if (save === 200) {
      if (method === "PUT") {
        stored.add(id);
      } else {
        stored.delete(id);
      }
    }
    return reply({}, save);
  });
  vi.stubGlobal("fetch", fetchMock);
  return { stored, calls };
}

// The account and favorites stores are module state: load fresh copies for every test.
async function load() {
  vi.resetModules();
  const { FavoriteButton } = await import("./FavoriteButton");
  const { FavoritesNotice } = await import("./FavoritesNotice");
  return { FavoriteButton, FavoritesNotice };
}

const star = (name: string) => screen.getByRole("button", { name: `Favorit: ${name}` });

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("FavoriteButton", () => {
  it("is a toggle button named after the tour", async () => {
    server({ signedIn: false });
    const { FavoriteButton } = await load();
    render(<FavoriteButton tour={tour("1", "Piz Palü")} />);
    expect(star("Piz Palü").getAttribute("aria-pressed")).toBe("false");
  });

  it("asks signed-out visitors to sign in, returning to this page, and saves nothing", async () => {
    const { calls } = server({ signedIn: false });
    const { FavoriteButton, FavoritesNotice } = await load();
    const user = userEvent.setup();
    render(
      <>
        <FavoriteButton tour={tour("1", "A")} />
        <FavoritesNotice scope="page" />
      </>,
    );

    await waitFor(() => expect(calls).toContain("GET /api/account"));
    await user.click(star("A"));

    const notice = await screen.findByRole("status");
    expect(notice.textContent).toContain("Melde dich an, um Favoriten zu speichern.");
    expect(screen.getByRole("link", { name: "Anmelden" }).getAttribute("href")).toBe("/login?next=%2F");
    expect(star("A").getAttribute("aria-pressed")).toBe("false");
    expect(calls.filter((call) => call.includes("/api/favorites"))).toEqual([]);

    await user.click(screen.getByRole("button", { name: "Hinweis schliessen" }));
    expect(screen.getByRole("status").textContent).toBe("");
  });

  it("shows the account's favorites and saves changes, updating every star of the tour", async () => {
    const { stored, calls } = server({ signedIn: true, favorites: ["2"] });
    const { FavoriteButton } = await load();
    const user = userEvent.setup();
    render(
      <>
        <FavoriteButton tour={tour("1", "A")} />
        <FavoriteButton tour={tour("1", "B")} />
        <FavoriteButton tour={tour("2", "C")} />
      </>,
    );

    await waitFor(() => expect(star("C").getAttribute("aria-pressed")).toBe("true"));
    await user.click(star("A"));
    expect(star("B").getAttribute("aria-pressed")).toBe("true");
    await waitFor(() => expect(stored.has("1")).toBe(true));

    await user.click(star("C"));
    await waitFor(() => expect(stored.has("2")).toBe(false));
    expect(calls).toContain("PUT /api/favorites/1");
    expect(calls).toContain("DELETE /api/favorites/2");
  });

  it("undoes the change and says so when saving fails", async () => {
    server({ signedIn: true, save: 500 });
    const { FavoriteButton, FavoritesNotice } = await load();
    const user = userEvent.setup();
    render(
      <>
        <FavoriteButton tour={tour("1", "A")} />
        <FavoritesNotice scope="page" />
      </>,
    );

    await waitFor(() => expect(fetch).toHaveBeenCalledWith("/api/favorites", expect.anything()));
    await user.click(star("A"));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("Der Favorit konnte nicht gespeichert werden."),
    );
    expect(star("A").getAttribute("aria-pressed")).toBe("false");
  });

  it("moves favorites v1.28 kept in the browser into the account once", async () => {
    localStorage.setItem("favorite-tours", '["5", "x"]');
    const { stored } = server({ signedIn: true, favorites: ["2"] });
    const { FavoriteButton } = await load();
    render(<FavoriteButton tour={tour("5", "Old")} />);

    await waitFor(() => expect(star("Old").getAttribute("aria-pressed")).toBe("true"));
    expect([...stored].sort()).toEqual(["2", "5"]);
    expect(localStorage.getItem("favorite-tours")).toBeNull();
  });

  it("leaves browser favorites alone while signed out", async () => {
    localStorage.setItem("favorite-tours", '["5"]');
    const { calls } = server({ signedIn: false });
    const { FavoriteButton } = await load();
    render(<FavoriteButton tour={tour("5", "Old")} />);

    await waitFor(() => expect(calls).toContain("GET /api/account"));
    expect(star("Old").getAttribute("aria-pressed")).toBe("false");
    expect(localStorage.getItem("favorite-tours")).toBe('["5"]');
  });

  it("renders nothing for a tour without a detail page", async () => {
    server({ signedIn: false });
    const { FavoriteButton } = await load();
    const { container } = render(<FavoriteButton tour={tour(null)} />);
    expect(container.innerHTML).toBe("");
  });
});
