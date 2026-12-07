import { useMemo, useSyncExternalStore } from 'react';

import { useAuth } from '@/features/auth/auth-provider';
import { readSync, writeSync } from '@/lib/sync-storage';

import { markStamped, unstampedTrips } from './stamped';
import { usePassport } from './use-passport';

const storage = { read: readSync, write: writeSync };

let version = 0;
const listeners = new Set<() => void>();
const subscribe = (onChange: () => void) => {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
};

export function useNewStamps() {
  const { session, isDemoMode } = useAuth();
  const userId = isDemoMode ? 'demo' : (session?.user.id ?? null);
  const { completed, isPending } = usePassport();
  const current = useSyncExternalStore(
    subscribe,
    () => version,
    () => version,
  );

  const ids = completed.map((trip) => trip.id).join(',');
  const newIds = useMemo(
    () => (userId && !isPending ? unstampedTrips(storage, userId, ids ? ids.split(',') : []) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId, isPending, ids, current],
  );

  return {
    newIds,
    markStamped: (tripId: string) => {
      if (!userId) return;
      markStamped(storage, userId, tripId);
      version += 1;
      for (const listener of listeners) listener();
    },
  };
}
