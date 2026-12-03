import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

import { useAuth } from '@/features/auth/auth-provider';
import { tripKeys } from '@/features/trips/use-trips';
import { supabase } from '@/lib/supabase';

import type { RankingEntry } from './ranking';

/** Data from the network is validated before the UI trusts it. */
const rowSchema = z.object({
  user_id: z.string(),
  display_name: z.string(),
  countries: z.number().int().min(0),
  trips: z.number().int().min(0),
  is_me: z.boolean(),
});

/** Under ['trips']: completing a trip (or a realtime change) refreshes the ranking too. */
const rankingKey = [...tripKeys.all, 'passport-ranking'] as const;

export function useRanking() {
  const { session } = useAuth();
  return useQuery({
    queryKey: [...rankingKey, session?.user.id],
    enabled: Boolean(supabase && session),
    queryFn: async (): Promise<RankingEntry[]> => {
      if (!supabase) return [];
      const { data, error } = await supabase.rpc('passport_leaderboard');
      if (error) throw error;
      return z
        .array(rowSchema)
        .parse(data)
        .map((row) => ({
          userId: row.user_id,
          name: row.display_name,
          countries: row.countries,
          trips: row.trips,
          isMe: row.is_me,
        }));
    },
  });
}

/** Settings switch: whether my trip mates see my passport totals. */
export function useSetPassportPublic() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (value: boolean) => {
      if (!supabase || !userId) throw new Error('Not signed in');
      const { error } = await supabase
        .from('profiles')
        .update({ passport_public: value })
        .eq('id', userId);
      if (error) throw error;
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['profile', userId] });
      void queryClient.invalidateQueries({ queryKey: rankingKey });
    },
  });
}
