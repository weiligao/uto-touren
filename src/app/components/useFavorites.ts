"use client";

import { reloadAccount, useAccount } from "@/app/useAccount";
import { favoriteId, LEGACY_FAVORITES_KEY, parseLegacyFavorites } from "@/lib/favorites";
import type { Tour } from "@/lib/types";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { showNotice, type NoticeScope } from "./noticeStore";

// One store for the page: every star, the filter and the calendar read the same set.
// Loaded from /api/favorites once the account is known to be signed in.
const EMPTY: ReadonlySet<string> = new Set();
let favorites: ReadonlySet<string> | null = null;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function set(next: ReadonlySet<string>) {
  favorites = next;
  listeners.forEach((listener) => listener());
}

/**
 * v1.28 kept favorites in the browser. After signing in, move them into the account
 * once and delete them here. Kept on a network error, so the next page load tries again.
 */
async function moveLegacyFavorites(): Promise<void> {
  let ids: string[];
  try {
    ids = parseLegacyFavorites(localStorage.getItem(LEGACY_FAVORITES_KEY));
  } catch {
    return; // Storage blocked: nothing to move.
  }
  const res = ids.length > 0 ? await fetch("/api/favorites", postJson({ tourNumbers: ids })).catch(() => null) : null;
  if (res?.ok) {
    set(new Set(((await res.json()) as { favorites: string[] }).favorites));
  }
  if (ids.length === 0 || (res && res.status < 500)) {
    localStorage.removeItem(LEGACY_FAVORITES_KEY);
  }
}

function postJson(body: unknown): RequestInit {
  return { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

function load(): Promise<void> {
  loading ??= fetch("/api/favorites", { cache: "no-store" })
    .then(async (res) => {
      if (res.ok) {
        set(new Set(((await res.json()) as { favorites: string[] }).favorites));
        await moveLegacyFavorites();
      }
    })
    .catch(() => {
      loading = null; // Try again on the next render that needs them.
    });
  return loading;
}

async function save(id: string, add: boolean, scope: NoticeScope) {
  const before = favorites ?? EMPTY;
  const next = new Set(before);
  if (add) {
    next.add(id);
  } else {
    next.delete(id);
  }
  set(next);
  const res = await fetch(`/api/favorites/${id}`, { method: add ? "PUT" : "DELETE" }).catch(() => null);
  if (res?.ok) {
    return;
  }
  set(before);
  if (res?.status === 401) {
    // The session ended (signed out elsewhere, or the account was deleted).
    await reloadAccount();
    showNotice({ scope, kind: "signIn" });
  } else {
    showNotice({ scope, kind: "saveFailed" });
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export interface Favorites {
  favorites: ReadonlySet<string>;
  /** "loading" until the account and its favorites are known. */
  status: "loading" | "signedOut" | "ready";
  isFavorite: (tour: Tour) => boolean;
  /**
   * Add or remove the tour, saved in the account. Signed out, it shows the sign-in
   * notice in `scope` instead. A tour without an ID (see favoriteId) is ignored.
   */
  toggle: (tour: Tour, scope?: NoticeScope) => void;
}

/** The signed-in visitor's favorite tours (see src/server/favorites.ts). */
export function useFavorites(): Favorites {
  const account = useAccount();
  const current = useSyncExternalStore(
    subscribe,
    () => favorites,
    () => null,
  );
  const signedIn = account.status === "signedIn";
  useEffect(() => {
    if (signedIn) {
      void load();
    }
  }, [signedIn]);

  let status: Favorites["status"] = "loading";
  if (account.status === "signedOut") {
    status = "signedOut";
  } else if (signedIn && current) {
    status = "ready";
  }
  const shown = status === "ready" && current ? current : EMPTY;
  const isFavorite = useCallback(
    (tour: Tour) => {
      const id = favoriteId(tour);
      return id !== null && shown.has(id);
    },
    [shown],
  );
  const toggle = useCallback(
    (tour: Tour, scope: NoticeScope = "page") => {
      const id = favoriteId(tour);
      if (id === null || status === "loading") {
        return;
      }
      if (status === "signedOut") {
        showNotice({ scope, kind: "signIn" });
        return;
      }
      void save(id, !shown.has(id), scope);
    },
    [shown, status],
  );
  return { favorites: shown, status, isFavorite, toggle };
}
