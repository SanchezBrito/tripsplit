import { useMemo } from 'react';

import { useTrips } from '@/features/trips/use-trips';

import { achievements, levelFor, passportStats, passportTrips } from './passport';

/** Everything the passport shows, worked out from my trips. */
export function usePassport() {
  const { data: trips, isPending } = useTrips();
  return useMemo(() => {
    const all = trips ?? [];
    const stats = passportStats(all);
    return {
      isPending,
      trips: all,
      completed: passportTrips(all),
      stats,
      level: levelFor(stats.countries),
      achievements: achievements(all),
    };
  }, [trips, isPending]);
}
