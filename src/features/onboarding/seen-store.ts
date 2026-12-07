import { useSyncExternalStore } from 'react';

const DEFAULT_KEY = 'tripsplit.onboarding-seen';

type SyncStorage = {
  read: (key: string) => string | null;
  write: (key: string, value: string) => void;
};

export function createSeenStore(storage: SyncStorage, key: string = DEFAULT_KEY) {
  let seen = (() => {
    try {
      return storage.read(key) === '1';
    } catch {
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
      } catch {}
      for (const listener of listeners) listener();
    },
    reset: () => {
      seen = false;
      try {
        storage.write(key, '0');
      } catch {}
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
