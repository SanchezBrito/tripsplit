import { useSyncExternalStore } from 'react';

const DEFAULT_KEY = 'tripsplit.onboarding-seen';

type SyncStorage = {
  read: (key: string) => string | null;
  write: (key: string, value: string) => void;
};

/**
 * A tiny store: "seen" yes/no, saved on the device under `key`, and a hook that
 * re-renders on change. `reset` makes it show again (e.g. "see the tutorial again").
 */
export function createSeenStore(storage: SyncStorage, key: string = DEFAULT_KEY) {
  let seen = (() => {
    try {
      return storage.read(key) === '1';
    } catch {
      // Storage unavailable (private browsing...): show the welcome, never crash.
      return false;
    }
  })();
  const listeners = new Set<() => void>();

  return {
    get: () => seen,
    markSeen: () => {
      seen = true;
      try {
        storage.write(key, '1');
      } catch {
        // Not saved: the welcome shows again next time, which is harmless.
      }
      for (const listener of listeners) listener();
    },
    reset: () => {
      seen = false;
      try {
        storage.write(key, '0');
      } catch {
        // Not saved: it shows this time anyway.
      }
      for (const listener of listeners) listener();
    },
    useSeen: () =>
      useSyncExternalStore(
        (onChange) => {
          listeners.add(onChange);
          return () => listeners.delete(onChange);
        },
        () => seen,
        () => seen,
      ),
  };
}
