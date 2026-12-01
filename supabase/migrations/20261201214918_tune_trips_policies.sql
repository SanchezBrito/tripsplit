-- =============================================================================
-- Fixes from `supabase db advisors` after the trips migration.
-- =============================================================================

-- Foreign key without an index: deleting a profile would scan every trip.
create index trips_created_by_idx on public.trips (created_by);

-- Two permissive SELECT policies on profiles are evaluated one after the other for
-- every row. One policy with the same rule (OR) is equivalent and faster.
drop policy "profiles: read own" on public.profiles;
drop policy "profiles: read trip mates" on public.profiles;

create policy "profiles: read own and trip mates"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()) or (select private.shares_trip_with(id)));
