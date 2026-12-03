import { useSyncExternalStore } from 'react';

const KEY = 'tripsplit.onboarding-seen';

type SyncStorage = {
  read: (key: string) => string | null;
  write: (key: string, value: string) => void;
};

/** A tiny store: "seen" yes/no, saved on the device, and a hook that re-renders on change. */
export function createSeenStore(storage: SyncStorage) {
  let seen = (() => {
    try {
      return storage.read(KEY) === '1';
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
        storage.write(KEY, '1');
      } catch {
        // Not saved: the welcome shows again next time, which is harmless.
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
