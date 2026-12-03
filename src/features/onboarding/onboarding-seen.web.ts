import { createSeenStore } from './seen-store';

/** Web version of `onboarding-seen.ts`: localStorage is synchronous too. */
export const onboardingSeen = createSeenStore({
  read: (key) => globalThis.localStorage?.getItem(key) ?? null,
  write: (key, value) => globalThis.localStorage?.setItem(key, value),
});
