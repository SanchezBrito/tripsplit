-- =============================================================================
-- "Trip completed": the organiser closes a trip and it moves to the history.
-- The existing policy "trips: owner updates" already limits who can change it;
-- only the new column is granted for update. Setting it back to null reopens the trip.
-- =============================================================================

alter table public.trips
  add column completed_at timestamptz;

-- Nobody can complete a trip in the future.
alter table public.trips
  add constraint trips_completed_not_future check (completed_at is null or completed_at <= now() + interval '5 minutes');

grant update (completed_at) on public.trips to authenticated;
