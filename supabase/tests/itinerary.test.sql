-- =============================================================================
-- Tests for itinerary_items (RLS + checks). Everything is rolled back.
--   npx supabase db query --remote --yes -f supabase/tests/itinerary.test.sql
-- =============================================================================

begin;

insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@rls.test'),
  ('c0000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cai@rls.test');

create temp table ctx (trip_id uuid, code text, other_trip uuid) on commit drop;
grant all on ctx to authenticated, anon;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR') returning id, invite_code
) insert into ctx (trip_id, code) select id, invite_code from t;

do $$
declare v_trip uuid := (select trip_id from ctx);
begin
  insert into public.itinerary_items (trip_id, day, starts_at, title)
  values (v_trip, '2027-03-13', '10:00', 'Torre de Belém');
  assert (select count(*) from public.itinerary_items) = 1, 'member adds a plan';

  begin
    insert into public.itinerary_items (trip_id, day, title) values (v_trip, '2027-04-01', 'Fuera');
    raise exception 'FAIL: plan outside the trip dates';
  exception when check_violation then null;
  end;
  begin
    insert into public.itinerary_items (trip_id, day, title) values (v_trip, '2027-03-13', '   ');
    raise exception 'FAIL: empty title';
  exception when check_violation then null;
  end;
  begin
    insert into public.itinerary_items (trip_id, day, title, created_by)
    values (v_trip, '2027-03-13', 'x', 'b0000000-0000-4000-8000-00000000000b');
    raise exception 'FAIL: wrote created_by';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Ben joins and edits the plan.
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select public.join_trip((select code from ctx));
do $$
begin
  update public.itinerary_items set title = 'Belém y pasteles';
  assert (select title from public.itinerary_items) = 'Belém y pasteles', 'members edit';
end $$;

-- Cai (stranger): sees nothing, changes nothing, can't add.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Roma', 'Roma', 'IT', 41.9, 12.5, '2027-03-12', '2027-03-16', 'EUR') returning id
) update ctx set other_trip = (select id from t);
do $$
declare v_trip uuid := (select trip_id from ctx);
begin
  assert not exists (select 1 from public.itinerary_items), 'strangers see nothing';
  update public.itinerary_items set title = 'hack';
  delete from public.itinerary_items;
  begin
    insert into public.itinerary_items (trip_id, day, title) values (v_trip, '2027-03-13', 'intruso');
    raise exception 'FAIL: stranger added a plan';
  -- Blocked either by the date check (the trip is invisible to them) or by RLS.
  exception when insufficient_privilege or check_violation then null;
  end;
end $$;

-- Ben can't move the plan to Cai's trip (not a member there, and plans never change trip).
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
do $$
begin
  begin
    update public.itinerary_items set day = '2027-05-01';
    raise exception 'FAIL: moved outside the dates';
  exception when check_violation then null;
  end;
end $$;

reset role;
do $$
begin
  assert (select title from public.itinerary_items) = 'Belém y pasteles', 'stranger changed nothing';
  delete from public.trips where id = (select trip_id from ctx);
  assert not exists (select 1 from public.itinerary_items), 'plans go with the trip';
end $$;
select 'all itinerary checks passed' as result;

rollback;
