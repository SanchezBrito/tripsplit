import { z } from 'zod';

import { TripError, tripErrorKey } from '@/features/trips/api';
import { supabase } from '@/lib/supabase';

export type ChatMessage = {
  id: string;
  tripId: string;
  userId: string;
  body: string;
  /** ISO timestamp from the database. */
  createdAt: string;
};

/** Same limits as the database check. */
export const messageBodySchema = z.string().trim().min(1).max(500);

const rowSchema = z.object({
  id: z.string(),
  trip_id: z.string(),
  user_id: z.string(),
  body: z.string(),
  created_at: z.string(),
});

/** How many recent messages the chat loads. Enough for "quick" group talk. */
export const CHAT_PAGE = 100;

/** Newest first. */
export async function fetchMessages(tripId: string): Promise<ChatMessage[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('trip_messages')
    .select('id, trip_id, user_id, body, created_at')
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
    }));
}

export async function sendMessage(tripId: string, text: string): Promise<void> {
  if (!supabase) throw new TripError('trips.errors.demo');
  const body = messageBodySchema.parse(text);
  // user_id and created_at are filled in by the database.
  const { error } = await supabase.from('trip_messages').insert({ trip_id: tripId, body });
  if (error) throw new TripError(tripErrorKey(error));
}

export async function deleteMessage(id: string): Promise<void> {
  if (!supabase) throw new TripError('trips.errors.demo');
  const { error } = await supabase.from('trip_messages').delete().eq('id', id);
  if (error) throw new TripError(tripErrorKey(error));
}
