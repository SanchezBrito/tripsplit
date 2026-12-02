import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/auth-provider';
import { supabase } from '@/lib/supabase';

import { useChatState } from './chat-state';

export const unreadKeys = {
  all: ['chat-unread'] as const,
  trip: (tripId: string, since: string | undefined) => ['chat-unread', tripId, since] as const,
};

/** Biggest number shown on a badge; above it the badge says "9+". */
export const BADGE_MAX = 9;

export function badgeLabel(count: number): string {
  return count > BADGE_MAX ? `${BADGE_MAX}+` : String(count);
}

/**
 * Messages from other people in a trip's chat since I last opened it. Only a count is
 * asked (`head: true`), not the messages. RLS limits it to my trips.
 */
export function useUnreadCount(tripId: string) {
  const { session } = useAuth();
  const me = session?.user.id;
  const since = useChatState((state) => state.lastReadAt[tripId]);

  return useQuery({
    queryKey: unreadKeys.trip(tripId, since),
    enabled: Boolean(supabase && me),
    queryFn: async () => {
      if (!supabase || !me) return 0;
      let query = supabase
        .from('trip_messages')
        .select('id', { count: 'exact', head: true })
        .eq('trip_id', tripId)
        .neq('user_id', me);
      if (since) query = query.gt('created_at', since);
      const { count, error } = await query;
      if (error) throw error;
      return count ?? 0;
    },
  });
}
