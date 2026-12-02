import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId } from 'react';

import { useAuth } from '@/features/auth/auth-provider';
import { supabase } from '@/lib/supabase';

import { deleteMessage, fetchMessages, sendMessage, type ChatMessage } from './api';

export const chatKeys = {
  messages: (tripId: string) => ['chat', tripId] as const,
};

/**
 * Messages of a trip, kept live: a Realtime subscription for this trip refreshes them
 * when someone writes. Realtime applies RLS, so only members hear about new messages.
 */
export function useMessages(tripId: string) {
  const queryClient = useQueryClient();
  // Each screen that shows the chat gets its own channel name (the preview and the chat
  // screen can be mounted at the same time).
  const instance = useId();
  const query = useQuery({
    queryKey: chatKeys.messages(tripId),
    queryFn: () => fetchMessages(tripId),
  });

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    const refresh = () =>
      void queryClient.invalidateQueries({ queryKey: chatKeys.messages(tripId) });
    const channel = client
      .channel(`chat-${tripId}-${instance}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'trip_messages', filter: `trip_id=eq.${tripId}` },
        refresh,
      )
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [tripId, queryClient, instance]);

  return query;
}

/** Sends a message and shows it right away (optimistic), before the server confirms. */
export function useSendMessage(tripId: string) {
  const queryClient = useQueryClient();
  const userId = useAuth().session?.user.id ?? '';
  const key = chatKeys.messages(tripId);

  return useMutation({
    mutationFn: (body: string) => sendMessage(tripId, body),
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ChatMessage[]>(key);
      const pending: ChatMessage = {
        id: `pending-${Date.now()}`,
        tripId,
        userId,
        body: body.trim(),
        createdAt: new Date().toISOString(),
      };
      queryClient.setQueryData<ChatMessage[]>(key, (list) => [pending, ...(list ?? [])]);
      return { previous };
    },
    onError: (_error, _body, context) => {
      queryClient.setQueryData(key, context?.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export function useDeleteMessage(tripId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteMessage,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chatKeys.messages(tripId) }),
  });
}
