"use client";

import { useSyncExternalStore } from "react";

/**
 * A notice about the last click on a star: signed out ("sign in to save"), or saving
 * failed. It shows where the click happened: in the tour dialog, which keeps focus
 * inside it, or at the bottom of the page everywhere else.
 */
export type NoticeScope = "page" | "dialog";
export type Notice = { scope: NoticeScope; kind: "signIn" | "saveFailed" } | null;

let notice: Notice = null;
const listeners = new Set<() => void>();

export function showNotice(next: Notice) {
  notice = next;
  listeners.forEach((listener) => listener());
}

/** Close the notice, if it shows in this scope. */
export function closeNotice(scope: NoticeScope) {
  if (notice?.scope === scope) {
    showNotice(null);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useNotice(): Notice {
  return useSyncExternalStore(
    subscribe,
    () => notice,
    () => null,
  );
}
