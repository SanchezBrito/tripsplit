import { z } from 'zod';

import { supabase } from '@/lib/supabase';

import { mockMe, mockTrips } from './mock-trips';
import {
  TRIP_SELECT,
  toTripSummary,
  tripRowSchema,
  type BlockFormValues,
  type TripFormValues,
} from './schemas';
import type { TripSummary } from './types';

export type TripErrorKey =
  | 'trips.errors.demo'
  | 'trips.errors.notFound'
  | 'trips.errors.invalid'
  | 'trips.errors.forbidden'
  | 'join.errors.notFound'
  | 'trips.errors.generic';

export class TripError extends Error {
  constructor(readonly key: TripErrorKey) {
    super(key);
    this.name = 'TripError';
  }
}

export function tripErrorKey(error: { code?: string } | null | undefined): TripErrorKey {
  switch (error?.code) {
    case 'PGRST116':
      return 'trips.errors.notFound';
    case '23514':
    case '22P02':
      return 'trips.errors.invalid';
    case '42501':
      return 'trips.errors.forbidden';
    case 'P0002':
      return 'join.errors.notFound';
    default:
      return 'trips.errors.generic';
  }
}

function client() {
  if (!supabase) throw new TripError('trips.errors.demo');
  return supabase;
}

function fail(error: { code?: string }): never {
  throw new TripError(tripErrorKey(error));
}

export async function fetchTrips(userId: string | undefined): Promise<TripSummary[]> {
  if (!supabase) return mockTrips;
  const { data, error } = await supabase
    .from('trips')
    .select(TRIP_SELECT)
    .order('start_date', { ascending: true });
  if (error) fail(error);
  return z
    .array(tripRowSchema)
    .parse(data)
    .map((row) => toTripSummary(row, userId ?? ''));
}

export async function fetchTrip(id: string, userId: string | undefined): Promise<TripSummary> {
  if (!supabase) {
    const trip = mockTrips.find((candidate) => candidate.id === id);
    if (!trip) throw new TripError('trips.errors.notFound');
    return trip;
  }
  const { data, error } = await supabase.from('trips').select(TRIP_SELECT).eq('id', id).single();
  if (error) fail(error);
  return toTripSummary(tripRowSchema.parse(data), userId ?? mockMe.id);
}

function tripColumns(values: TripFormValues) {
  return {
    name: values.name,
    destination_name: values.destination.name,
    country_code: values.destination.countryCode,
    lat: values.destination.lat,
    lng: values.destination.lng,
    start_date: values.startDate,
    end_date: values.endDate,
    currency: values.currency,
    cover: values.cover,
  };
}

export async function createTrip(values: TripFormValues): Promise<string> {
  const { data, error } = await client()
    .from('trips')
    .insert(tripColumns(values))
    .select('id')
    .single();
  if (error) fail(error);
  return data.id;
}

export async function updateTrip(id: string, values: TripFormValues): Promise<void> {
  const { error } = await client().from('trips').update(tripColumns(values)).eq('id', id);
  if (error) fail(error);
}

export async function setTripCompleted(id: string, completed: boolean): Promise<void> {
  const { error } = await client()
    .from('trips')
    .update({ completed_at: completed ? new Date().toISOString() : null })
    .eq('id', id);
  if (error) fail(error);
}

export async function deleteTrip(id: string): Promise<void> {
  const covers = client().storage.from('trip-covers');
  const { data: files } = await covers.list(id);
  if (files && files.length > 0) await covers.remove(files.map((file) => `${id}/${file.name}`));

  const { error } = await client().from('trips').delete().eq('id', id);
  if (error) fail(error);
}

export async function joinTrip(code: string): Promise<string> {
  const { data, error } = await client().rpc('join_trip', { code });
  if (error) fail(error);
  return data;
}

export async function regenerateInviteCode(tripId: string): Promise<string> {
  const { data, error } = await client().rpc('regenerate_invite_code', { p_trip_id: tripId });
  if (error) fail(error);
  return data;
}

export async function transferOwnership(tripId: string, newOwner: string): Promise<void> {
  const { error } = await client().rpc('transfer_trip_ownership', {
    p_trip_id: tripId,
    p_new_owner: newOwner,
  });
  if (error) fail(error);
}

export async function addGuest(tripId: string, name: string): Promise<string> {
  const { data, error } = await client().rpc('add_guest', { p_trip_id: tripId, p_name: name });
  if (error) fail(error);
  return data;
}

export async function renameGuest(guestId: string, name: string): Promise<void> {
  const { error } = await client().rpc('rename_guest', { p_guest_id: guestId, p_name: name });
  if (error) fail(error);
}

export async function claimGuest(guestId: string): Promise<void> {
  const { error } = await client().rpc('claim_guest', { p_guest_id: guestId });
  if (error) fail(error);
}

export async function leaveTrip(tripId: string, userId: string): Promise<void> {
  const { error } = await client()
    .from('trip_members')
    .delete()
    .eq('trip_id', tripId)
    .eq('user_id', userId);
  if (error) fail(error);
}

export async function createBlock(
  tripId: string,
  values: BlockFormValues,
  position: number,
): Promise<void> {
  const { error } = await client().from('budget_blocks').insert({
    trip_id: tripId,
    name: values.name,
    category: values.category,
    amount_minor: values.amount,
    position,
  });
  if (error) fail(error);
}

export async function updateBlock(id: string, values: BlockFormValues): Promise<void> {
  const { error } = await client()
    .from('budget_blocks')
    .update({ name: values.name, category: values.category, amount_minor: values.amount })
    .eq('id', id);
  if (error) fail(error);
}

export async function deleteBlock(id: string): Promise<void> {
  const { error } = await client().from('budget_blocks').delete().eq('id', id);
  if (error) fail(error);
}
