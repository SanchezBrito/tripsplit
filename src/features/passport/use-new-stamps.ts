import { useMemo, useSyncExternalStore } from 'react';

import { useAuth } from '@/features/auth/auth-provider';
import { readSync, writeSync } from '@/lib/sync-storage';

import { markStamped, unstampedTrips } from './stamped';
import { usePassport } from './use-passport';

const storage = { read: readSync, write: writeSync };

// Bumped when a stamp is marked, so every screen showing "New stamp!" updates.
let version = 0;
const listeners = new Set<() => void>();
const subscribe = (onChange: () => void) => {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
};

/** Completed trips I haven't seen the stamp ceremony for, and how to mark one as seen. */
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
    () =>
      // Also with no completed trips yet: that first run is what records 'nothing stamped',
      // so the very first completed trip still gets its ceremony.
      userId && !isPending ? unstampedTrips(storage, userId, ids ? ids.split(',') : []) : [],
    // `current` re-runs it after a stamp is marked.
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
