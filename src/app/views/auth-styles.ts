// Button and message styles shared by the sign-in and account pages.

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glacier-600";

export const primaryButton = `inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-strong disabled:opacity-60 ${focus}`;

export const secondaryButton = `inline-flex min-h-11 items-center justify-center rounded-md border border-rock-300 bg-surface px-4 py-2 text-sm font-medium text-rock-800 hover:bg-rock-100 disabled:opacity-60 ${focus}`;

export const dangerButton = `inline-flex min-h-11 items-center justify-center rounded-md border border-alert-error-border bg-alert-error-bg px-4 py-2 text-sm font-medium text-alert-error-text hover:brightness-95 disabled:opacity-60 ${focus}`;

export const errorBox =
  "rounded-md border border-alert-error-border bg-alert-error-bg px-4 py-3 text-sm text-alert-error-text";

export const noteBox = "rounded-md border border-glacier-200 bg-glacier-50 px-4 py-3 text-sm text-glacier-900";
