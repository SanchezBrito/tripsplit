-- =============================================================================
-- Phase 6: a log of receipt scans, used only to rate-limit the AI.
-- The photo itself is never stored: the Edge Function reads it, asks the AI and
-- forgets it. Each row just says "this user scanned a receipt for this trip at this time".
-- =============================================================================

create table public.receipt_scans (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  trip_id uuid not null references public.trips (id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.receipt_scans is 'One row per AI receipt scan, to limit scans per user and day.';

create index receipt_scans_user_time_idx on public.receipt_scans (user_id, created_at desc);
create index receipt_scans_trip_id_idx on public.receipt_scans (trip_id);

alter table public.receipt_scans enable row level security;

revoke all on public.receipt_scans from anon, authenticated;
-- The Edge Function acts as the user: it can count and add the user's own scans.
-- No update or delete: a user can't erase scans to get around the limit.
grant select on public.receipt_scans to authenticated;
grant insert (trip_id) on public.receipt_scans to authenticated;

create policy "receipt_scans: read own"
  on public.receipt_scans for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "receipt_scans: log own scans of my trips"
  on public.receipt_scans for insert
  to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_trip_member(trip_id)));
