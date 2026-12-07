import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { z } from 'zod';

import { useAuth } from '@/features/auth/auth-provider';
import type { TripSummary } from '@/features/trips/types';
import { tripKeys } from '@/features/trips/use-trips';
import { haptics } from '@/lib/haptics';
import { supabase } from '@/lib/supabase';

import { useChatState } from './chat-state';
import { unreadKeys } from './unread';
import { chatKeys } from './use-chat';

const newMessageSchema = z.object({
  id: z.string(),
  trip_id: z.string(),
  user_id: z.string(),
  body: z.string(),
});

export function ChatNotifier() {
  const { session } = useAuth();
  const me = session?.user.id;
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!supabase || !me) return;
    const client = supabase;

    const channel = client
      .channel(`chat-notifier-${me}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'trip_messages' },
        (payload) => {
          const parsed = newMessageSchema.safeParse(payload.new);
          if (!parsed.success) return;
          const message = parsed.data;
          void queryClient.invalidateQueries({ queryKey: chatKeys.messages(message.trip_id) });
          void queryClient.invalidateQueries({ queryKey: unreadKeys.all });
          if (message.user_id === me) return;

          const state = useChatState.getState();
          if (state.activeTripId === message.trip_id) {
            state.markRead(message.trip_id);
            return;
          }

          const trips = queryClient.getQueryData<TripSummary[]>(tripKeys.list(me)) ?? [];
          const trip = trips.find((candidate) => candidate.id === message.trip_id);
          const author = trip?.members.find((member) => member.id === message.user_id);
          haptics.tap();
          state.showToast({
            id: message.id,
            tripId: message.trip_id,
            tripName: trip?.name ?? '',
            authorId: message.user_id,
            authorName: author?.name ?? '',
            body: message.body.slice(0, 200),
          });
        },
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [me, queryClient]);

  return null;
}
