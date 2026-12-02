import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useId } from 'react';

import { useAuth } from '@/features/auth/auth-provider';
import { supabase } from '@/lib/supabase';

import {
  deleteMessage,
  editMessage,
  fetchChatTheme,
  fetchMessages,
  sendMessage,
  setChatTheme,
  toggleReaction,
  type ChatMessage,
} from './api';
import type { ChatThemeKey, Reaction } from './chat-themes';

export const chatKeys = {
  messages: (tripId: string) => ['chat', tripId] as const,
  theme: (tripId: string) => ['chat-theme', tripId] as const,
};

/**
 * Messages of a trip, kept live: Realtime subscriptions refresh them when someone writes,
 * edits, deletes or reacts, and refresh the chat theme when someone changes it.
 * Realtime applies RLS, so only members hear about it.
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
      // Reactions have no trip column: RLS already limits them to my trips.
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_reactions' }, refresh)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'trip_chat_settings',
          filter: `trip_id=eq.${tripId}`,
        },
        () => void queryClient.invalidateQueries({ queryKey: chatKeys.theme(tripId) }),
      )
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [tripId, queryClient, instance]);

  return query;
}

/** Sends a message (optionally answering another) and shows it right away. */
export function useSendMessage(tripId: string) {
  const queryClient = useQueryClient();
  const userId = useAuth().session?.user.id ?? '';
  const key = chatKeys.messages(tripId);

  return useMutation({
    mutationFn: ({ body, replyTo }: { body: string; replyTo: string | null }) =>
      sendMessage(tripId, body, replyTo),
    onMutate: async ({ body, replyTo }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ChatMessage[]>(key);
      const pending: ChatMessage = {
        id: `pending-${Date.now()}`,
        tripId,
        userId,
        body: body.trim(),
        createdAt: new Date().toISOString(),
        replyTo,
        editedAt: null,
        reactions: [],
      };
      queryClient.setQueryData<ChatMessage[]>(key, (list) => [pending, ...(list ?? [])]);
      return { previous };
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

/** Changes one of my messages, updating it on screen at once. */
export function useEditMessage(tripId: string) {
  const queryClient = useQueryClient();
  const key = chatKeys.messages(tripId);
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: string }) => editMessage(id, body),
    onMutate: async ({ id, body }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ChatMessage[]>(key);
      queryClient.setQueryData<ChatMessage[]>(key, (list) =>
        list?.map((message) =>
          message.id === id
            ? { ...message, body: body.trim(), editedAt: new Date().toISOString() }
            : message,
        ),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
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

/** Adds, changes or removes my reaction, showing it at once. */
export function useReact(tripId: string) {
  const queryClient = useQueryClient();
  const me = useAuth().session?.user.id ?? '';
  const key = chatKeys.messages(tripId);

  return useMutation({
    mutationFn: ({ message, emoji }: { message: ChatMessage; emoji: Reaction }) => {
      const current = message.reactions.find((reaction) => reaction.userId === me)?.emoji ?? null;
      return toggleReaction(message.id, emoji, current);
    },
    onMutate: async ({ message, emoji }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ChatMessage[]>(key);
      const current = message.reactions.find((reaction) => reaction.userId === me)?.emoji;
      const others = message.reactions.filter((reaction) => reaction.userId !== me);
      const reactions = current === emoji ? others : [...others, { userId: me, emoji }];
      queryClient.setQueryData<ChatMessage[]>(key, (list) =>
        list?.map((item) => (item.id === message.id ? { ...item, reactions } : item)),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export function useChatTheme(tripId: string) {
  return useQuery({
    queryKey: chatKeys.theme(tripId),
    queryFn: () => fetchChatTheme(tripId),
  });
}

export function useSetChatTheme(tripId: string) {
  const queryClient = useQueryClient();
  const key = chatKeys.theme(tripId);
  return useMutation({
    mutationFn: (theme: ChatThemeKey) => setChatTheme(tripId, theme),
    onMutate: async (theme) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ChatThemeKey>(key);
      queryClient.setQueryData(key, theme);
      return { previous };
    },
    onError: (_error, _theme, context) => queryClient.setQueryData(key, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}
