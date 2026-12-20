import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo from '@react-native-community/netinfo';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { onlineManager, QueryClient } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { shouldRetry } from './query-retry';

const DAY = 24 * 60 * 60 * 1000;
export const CACHE_MAX_AGE = 7 * DAY;
const STORAGE_KEY = 'tripsplit-query-cache';

export { shouldSaveQuery } from './query-cache-rules';

export const mutationKeys = {
  saveExpense: ['expenses', 'save'] as const,
};

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { gcTime: CACHE_MAX_AGE, retry: shouldRetry },
    },
  });
}

export const queryPersister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: STORAGE_KEY,
  throttleTime: 1000,
});

export async function clearSavedCache(client: QueryClient): Promise<void> {
  client.clear();
  await queryPersister.removeClient();
}

if (Platform.OS !== 'web') {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      setOnline(state.isConnected !== false && state.isInternetReachable !== false);
    }),
  );
}

export function useIsOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
    () => true,
  );
}
