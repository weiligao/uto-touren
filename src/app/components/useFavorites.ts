"use client";

import { FAVORITES_STORAGE_KEY, favoriteId, parseFavorites, serializeFavorites } from "@/lib/favorites";
import type { Tour } from "@/lib/types";
import { useCallback, useSyncExternalStore } from "react";

// One store for the page: every star button and the filter read the same set.
// Loaded from localStorage on first use; null until then.
let favorites: ReadonlySet<string> | null = null;
const listeners = new Set<() => void>();
const EMPTY: ReadonlySet<string> = new Set();

function readStorage(): ReadonlySet<string> {
  try {
    return parseFavorites(localStorage.getItem(FAVORITES_STORAGE_KEY));
  } catch {
    return EMPTY; // storage blocked
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

/** Another tab changed the favorites. */
function onStorage(event: StorageEvent) {
  if (event.key === FAVORITES_STORAGE_KEY || event.key === null) {
    favorites = readStorage();
    notify();
  }
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    window.addEventListener("storage", onStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("storage", onStorage);
    }
  };
}

function getSnapshot(): ReadonlySet<string> {
  favorites ??= readStorage();
  return favorites;
}

// The server can't know the stored favorites: hydration starts with none, then the
// stars fill in without a mismatch.
const getServerSnapshot = () => EMPTY;

function toggleId(id: string) {
  const next = new Set(getSnapshot());
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  favorites = next;
  try {
    localStorage.setItem(FAVORITES_STORAGE_KEY, serializeFavorites(next));
  } catch {
    // Storage blocked: the favorite still applies to this page view.
  }
  notify();
}

export interface Favorites {
  favorites: ReadonlySet<string>;
  isFavorite: (tour: Tour) => boolean;
  /** Add or remove the tour; a tour without an ID (see favoriteId) is ignored. */
  toggle: (tour: Tour) => void;
}

/** The visitor's favorite tours, kept in this browser (see src/lib/favorites.ts). */
export function useFavorites(): Favorites {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const isFavorite = useCallback(
    (tour: Tour) => {
      const id = favoriteId(tour);
      return id !== null && current.has(id);
    },
    [current],
  );
  const toggle = useCallback((tour: Tour) => {
    const id = favoriteId(tour);
    if (id !== null) {
      toggleId(id);
    }
  }, []);
  return { favorites: current, isFavorite, toggle };
}
