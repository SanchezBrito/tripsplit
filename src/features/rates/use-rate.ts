import { useQuery } from '@tanstack/react-query';

import { today } from '@/lib/date';

import { fetchRate } from './frankfurter';

const HOUR = 60 * 60 * 1000;

/**
 * Exchange rate between two currencies, for a day (or the latest).
 * Cached for 12 hours: the ECB publishes once a day.
 */
export function useRate(from: string, to: string, day: string | null = null) {
  const now = today();
  return useQuery({
    queryKey: ['rates', from, to, day && day < now ? day : 'latest'],
    queryFn: ({ signal }) => fetchRate(from, to, day, now, signal),
    enabled: from !== to,
    staleTime: 12 * HOUR,
    gcTime: 24 * HOUR,
    retry: 1,
  });
}
