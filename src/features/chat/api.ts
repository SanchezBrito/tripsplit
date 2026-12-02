import { z } from 'zod';

import { TripError, tripErrorKey } from '@/features/trips/api';
import { supabase } from '@/lib/supabase';

import { CHAT_THEME_KEYS, REACTIONS, type ChatThemeKey, type Reaction } from './chat-themes';

export type MessageReaction = { userId: string; emoji: Reaction };

export type ChatMessage = {
  id: string;
  tripId: string;
  userId: string;
  body: string;
  /** ISO timestamp from the database. */
  createdAt: string;
  /** The message this one answers, if any. */
  replyTo: string | null;
  /** When it was last edited (set by the database). */
  editedAt: string | null;
  reactions: MessageReaction[];
};

/** Same limits as the database check. */
export const messageBodySchema = z.string().trim().min(1).max(500);

const rowSchema = z.object({
  id: z.string(),
  trip_id: z.string(),
  user_id: z.string(),
  body: z.string(),
  created_at: z.string(),
  reply_to: z.string().nullable(),
  edited_at: z.string().nullable(),
  message_reactions: z.array(z.object({ user_id: z.string(), emoji: z.string() })).catch([]),
});

/** How many recent messages the chat loads. Enough for "quick" group talk. */
export const CHAT_PAGE = 100;

function client() {
  if (!supabase) throw new TripError('trips.errors.demo');
  return supabase;
}

/** Newest first, with their reactions. */
export async function fetchMessages(tripId: string): Promise<ChatMessage[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('trip_messages')
    .select(
      'id, trip_id, user_id, body, created_at, reply_to, edited_at, message_reactions ( user_id, emoji )',
    )
    .eq('trip_id', tripId)
    .order('created_at', { ascending: false })
    .limit(CHAT_PAGE);
  if (error) throw new TripError(tripErrorKey(error));
  return z
    .array(rowSchema)
    .parse(data)
    .map((row) => ({
      id: row.id,
      tripId: row.trip_id,
      userId: row.user_id,
      body: row.body,
      createdAt: row.created_at,
      replyTo: row.reply_to,
      editedAt: row.edited_at,
      // Only emojis we know are shown, whatever arrives.
      reactions: row.message_reactions.flatMap((reaction) =>
        REACTIONS.includes(reaction.emoji as Reaction)
          ? [{ userId: reaction.user_id, emoji: reaction.emoji as Reaction }]
          : [],
      ),
    }));
}

export async function sendMessage(
  tripId: string,
  text: string,
  replyTo: string | null,
): Promise<void> {
  const body = messageBodySchema.parse(text);
  // user_id and created_at are filled in by the database.
  const { error } = await client()
    .from('trip_messages')
    .insert({ trip_id: tripId, body, reply_to: replyTo });
  if (error) throw new TripError(tripErrorKey(error));
}

/** Changes the text of my message; the database stamps edited_at. */
export async function editMessage(id: string, text: string): Promise<void> {
  const body = messageBodySchema.parse(text);
  const { error } = await client().from('trip_messages').update({ body }).eq('id', id);
  if (error) throw new TripError(tripErrorKey(error));
}

/** "Unsend": deletes my message for everyone. */
export async function deleteMessage(id: string): Promise<void> {
  const { error } = await client().from('trip_messages').delete().eq('id', id);
  if (error) throw new TripError(tripErrorKey(error));
}

/**
 * My reaction to a message: adds it, changes it, or removes it when it is the same one.
 * `current` is my reaction today (from the loaded messages).
 */
export async function toggleReaction(
  messageId: string,
  emoji: Reaction,
  current: Reaction | null,
): Promise<void> {
  const db = client();
  let result;
  if (current === emoji) {
    result = await db.from('message_reactions').delete().eq('message_id', messageId);
  } else if (current) {
    result = await db.from('message_reactions').update({ emoji }).eq('message_id', messageId);
  } else {
    result = await db.from('message_reactions').insert({ message_id: messageId, emoji });
  }
  // RLS limits update/delete to my own row, so no user filter is needed.
  if (result.error) throw new TripError(tripErrorKey(result.error));
}

const themeRowSchema = z.object({ theme: z.string() }).nullable();

export async function fetchChatTheme(tripId: string): Promise<ChatThemeKey> {
  if (!supabase) return 'classic';
  const { data, error } = await supabase
    .from('trip_chat_settings')
    .select('theme')
    .eq('trip_id', tripId)
    .maybeSingle();
  if (error) throw new TripError(tripErrorKey(error));
  const theme = themeRowSchema.parse(data)?.theme;
  return CHAT_THEME_KEYS.includes(theme as ChatThemeKey) ? (theme as ChatThemeKey) : 'classic';
}

/** Any member can change the chat theme; everyone in the trip sees it. */
export async function setChatTheme(tripId: string, theme: ChatThemeKey): Promise<void> {
  const db = client();
  const { data, error } = await db
    .from('trip_chat_settings')
    .update({ theme })
    .eq('trip_id', tripId)
    .select('trip_id');
  if (error) throw new TripError(tripErrorKey(error));
  if (data.length > 0) return;
  const insert = await db.from('trip_chat_settings').insert({ trip_id: tripId, theme });
  if (insert.error) throw new TripError(tripErrorKey(insert.error));
}
