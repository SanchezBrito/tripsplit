-- =============================================================================
-- Quick chat inside each trip: short messages between its members, in real time.
-- =============================================================================

create table public.trip_messages (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);

comment on table public.trip_messages is 'Chat messages of a trip, visible only to its members.';

-- The chat loads the latest messages of one trip.
create index trip_messages_trip_time_idx on public.trip_messages (trip_id, created_at desc);
create index trip_messages_user_id_idx on public.trip_messages (user_id);

alter table public.trip_messages enable row level security;

revoke all on public.trip_messages from anon, authenticated;
grant select, delete on public.trip_messages to authenticated;
-- user_id and created_at are filled in by the database: nobody can write as someone else
-- or backdate a message. Messages can't be edited.
grant insert (trip_id, body) on public.trip_messages to authenticated;

-- Read: members of the trip.
create policy "trip_messages: members read"
  on public.trip_messages for select
  to authenticated
  using ((select private.is_trip_member(trip_id)));

-- Write: members, always as themselves.
create policy "trip_messages: members write as themselves"
  on public.trip_messages for insert
  to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_trip_member(trip_id)));

-- Delete: only your own messages.
create policy "trip_messages: delete own"
  on public.trip_messages for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- Realtime applies the policies above: each member only receives their trips' messages.
alter publication supabase_realtime add table public.trip_messages;
