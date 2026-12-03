import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useAuth } from '@/features/auth/auth-provider';
import { clearSavedCache } from '@/lib/query-client';

const OWNER_KEY = 'tripsplit-cache-owner';

/**
 * The saved data belongs to one person. When the signed-in user changes (sign out,
 * another account, an expired session), everything saved is forgotten, so nobody ever
 * sees someone else's trips on a shared phone.
 */
export function SessionCacheGuard() {
  const queryClient = useQueryClient();
  const { session, isLoading, isDemoMode } = useAuth();
  const userId = isDemoMode ? 'demo' : (session?.user.id ?? null);

  useEffect(() => {
    if (isLoading) return;
    void (async () => {
      const owner = await AsyncStorage.getItem(OWNER_KEY);
      if (owner === userId) return;
      await clearSavedCache(queryClient);
      if (userId) await AsyncStorage.setItem(OWNER_KEY, userId);
      else await AsyncStorage.removeItem(OWNER_KEY);
    })();
  }, [userId, isLoading, queryClient]);

  return null;
}
