import { createSeenStore } from './seen-store';

export const onboardingSeen = createSeenStore({
  read: (key) => globalThis.localStorage?.getItem(key) ?? null,
  write: (key, value) => globalThis.localStorage?.setItem(key, value),
});
