import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { onlineManager, QueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

/**
 * Offline support.
 *  - The server data the app has seen is saved on the phone, so it opens without
 *    connection with the last known trips, expenses and balances.
 *  - Without connection, saving an expense waits ("paused") and is sent by itself when
 *    the connection comes back, even if the app was closed in between.
 */

const DAY = 24 * 60 * 60 * 1000;
/** Saved data older than this is thrown away: a trip lasts days, not months. */
export const CACHE_MAX_AGE = 7 * DAY;
const STORAGE_KEY = 'tripsplit-query-cache';

export { shouldSaveQuery } from './query-cache-rules';

/** Mutations that can be replayed after a restart need a key and a default function. */
export const mutationKeys = {
  saveExpense: ['expenses', 'save'] as const,
};

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      // Kept in memory as long as on disk, or the saved copy would be dropped.
      queries: { gcTime: CACHE_MAX_AGE },
    },
  });
}

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: STORAGE_KEY,
  // Writes at most once a second, not on every small change.
  throttleTime: 1000,
});

/** Forgets every saved server answer: on sign out, so the next person sees nothing. */
export async function clearSavedCache(client: QueryClient): Promise<void> {
  client.clear();
  await queryPersister.removeClient();
}

// The browser already tells TanStack Query when it goes offline. On the phone we ask NetInfo.
if (Platform.OS !== 'web') {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      // null = not known yet: assume online rather than blocking everything.
      setOnline(state.isConnected !== false && state.isInternetReachable !== false);
    }),
  );
}

/** true while there is connection; re-renders when it changes. */
export function useIsOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
    () => true,
  );
}
