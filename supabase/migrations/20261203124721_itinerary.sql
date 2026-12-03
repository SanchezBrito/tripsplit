-- =============================================================================
-- Itinerary: a simple plan of the trip, day by day ("10:00 Torre de Belém").
--
-- Every member of the trip can read and edit the plan, like the budget.
-- The day must fall inside the trip's dates (trigger below). If the trip's dates
-- change later, plans outside the new dates stay and the app shows them apart.
-- =============================================================================

create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  day date not null,
  -- Optional time of day; plans without a time go first.
  starts_at time,
  title text not null check (char_length(trim(title)) between 1 and 80),
  note text check (note is null or char_length(note) <= 300),
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.itinerary_items is 'Day-by-day plan of a trip. Any member reads and edits it.';

create index itinerary_items_trip_day_idx on public.itinerary_items (trip_id, day);

create trigger itinerary_items_set_updated_at
  before update on public.itinerary_items
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- The day must be one of the trip's days, and a plan never moves to another trip.
-- SECURITY INVOKER: it only reads the trip the caller is already allowed to see.
-- -----------------------------------------------------------------------------

create function private.check_itinerary_item()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_start date;
  v_end date;
begin
  if tg_op = 'UPDATE' and new.trip_id <> old.trip_id then
    raise exception 'a plan cannot move to another trip' using errcode = '23514';
  end if;
  select t.start_date, t.end_date into v_start, v_end from public.trips t where t.id = new.trip_id;
  if v_start is null or new.day not between v_start and v_end then
    raise exception 'the day is outside the trip' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function private.check_itinerary_item() from public, anon, authenticated;

create trigger itinerary_items_check
  before insert or update of trip_id, day on public.itinerary_items
  for each row execute function private.check_itinerary_item();

-- At most 300 plans per trip: plenty for a long trip, and no way to flood one.
create function private.limit_itinerary_items()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.itinerary_items i where i.trip_id = new.trip_id) >= 300 then
    raise exception 'too many plans in this trip' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function private.limit_itinerary_items() from public, anon, authenticated;

create trigger itinerary_items_limit
  before insert on public.itinerary_items
  for each row execute function private.limit_itinerary_items();

-- -----------------------------------------------------------------------------
-- Access: only the columns the app writes. RLS: members of the trip, nobody else.
-- -----------------------------------------------------------------------------

alter table public.itinerary_items enable row level security;

revoke all on public.itinerary_items from anon, authenticated;
grant select, delete on public.itinerary_items to authenticated;
grant insert (id, trip_id, day, starts_at, title, note) on public.itinerary_items to authenticated;
grant update (day, starts_at, title, note) on public.itinerary_items to authenticated;

create policy "itinerary_items: members read"
  on public.itinerary_items for select
  to authenticated
  using ((select private.is_trip_member(trip_id)));

create policy "itinerary_items: members create"
  on public.itinerary_items for insert
  to authenticated
  with check ((select private.is_trip_member(trip_id)));

create policy "itinerary_items: members update"
  on public.itinerary_items for update
  to authenticated
  using ((select private.is_trip_member(trip_id)))
  with check ((select private.is_trip_member(trip_id)));

create policy "itinerary_items: members delete"
  on public.itinerary_items for delete
  to authenticated
  using ((select private.is_trip_member(trip_id)));

alter publication supabase_realtime add table public.itinerary_items;
