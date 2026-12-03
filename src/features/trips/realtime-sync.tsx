import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useAuth } from '@/features/auth/auth-provider';
import { supabase } from '@/lib/supabase';

import { tripKeys } from './use-trips';

const TABLES = [
  'trips',
  'trip_members',
  'budget_blocks',
  'expenses',
  'expense_shares',
  'itinerary_items',
] as const;
/** Several rows often change together (e.g. deleting a trip): refresh once. */
const DEBOUNCE_MS = 250;

/**
 * Listens to database changes and refreshes the trip queries, so when a friend edits
 * the budget you see it without pulling to refresh. Realtime applies the same RLS
 * policies as the API: each user only hears about their own trips.
 */
export function RealtimeSync() {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const userId = session?.user.id;

  useEffect(() => {
    if (!supabase || !userId) return;
    const client = supabase;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        void queryClient.invalidateQueries({ queryKey: tripKeys.all });
      }, DEBOUNCE_MS);
    };

    let channel = client.channel(`trips-sync-${userId}`);
    for (const table of TABLES) {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table }, refresh);
    }
    channel.subscribe();

    return () => {
      clearTimeout(timer);
      void client.removeChannel(channel);
    };
  }, [userId, queryClient]);

  return null;
}
