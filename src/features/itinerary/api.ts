import { z } from 'zod';

import { TripError, tripErrorKey } from '@/features/trips/api';
import { supabase } from '@/lib/supabase';

import type { PlanFormValues, PlanItem } from './plan';

/** Data from the network is validated before the UI trusts it. */
const planRowSchema = z.object({
  id: z.string(),
  trip_id: z.string(),
  day: z.string(),
  // Postgres sends "10:00:00": the app shows "10:00".
  starts_at: z
    .string()
    .nullable()
    .transform((time) => (time ? time.slice(0, 5) : null)),
  title: z.string(),
  note: z.string().nullable(),
});

function client() {
  if (!supabase) throw new TripError('trips.errors.demo');
  return supabase;
}

export async function fetchPlan(tripId: string): Promise<PlanItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('itinerary_items')
    .select('id, trip_id, day, starts_at, title, note')
    .eq('trip_id', tripId);
  if (error) throw new TripError(tripErrorKey(error));
  return z
    .array(planRowSchema)
    .parse(data)
    .map((row) => ({
      id: row.id,
      tripId: row.trip_id,
      day: row.day,
      startsAt: row.starts_at,
      title: row.title,
      note: row.note,
    }));
}

export async function addPlan(tripId: string, values: PlanFormValues): Promise<void> {
  const { error } = await client().from('itinerary_items').insert({
    trip_id: tripId,
    day: values.day,
    starts_at: values.startsAt,
    title: values.title,
    note: values.note,
  });
  if (error) throw new TripError(tripErrorKey(error));
}

export async function updatePlan(id: string, values: PlanFormValues): Promise<void> {
  const { error } = await client()
    .from('itinerary_items')
    .update({ day: values.day, starts_at: values.startsAt, title: values.title, note: values.note })
    .eq('id', id);
  if (error) throw new TripError(tripErrorKey(error));
}

export async function deletePlan(id: string): Promise<void> {
  const { error } = await client().from('itinerary_items').delete().eq('id', id);
  if (error) throw new TripError(tripErrorKey(error));
}
