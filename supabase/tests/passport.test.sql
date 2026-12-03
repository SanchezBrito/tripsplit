-- =============================================================================
-- Tests for the passport ranking. Everything is rolled back.
--   npx supabase db query --remote --yes -f supabase/tests/passport.test.sql
-- Ana and Ben travel together (Portugal). Ben also went to Japan with Cai, and to
-- Greenland (a territory: doesn't count). Dan is a stranger.
-- =============================================================================

begin;

insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@rls.test'),
  ('c0000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cai@rls.test'),
  ('d0000000-0000-4000-8000-00000000000d', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'dan@rls.test');

create temp table ctx (name text primary key, trip_id uuid, code text) on commit drop;
grant all on ctx to authenticated, anon;

set local role authenticated;

-- Ana: Portugal, with Ben and a guest. Completed.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2026-03-12', '2026-03-16', 'EUR') returning id, invite_code
) insert into ctx select 'pt', id, invite_code from t;
select public.add_guest((select trip_id from ctx where name = 'pt'), 'Laura');

select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select public.join_trip((select code from ctx where name = 'pt'));

-- Ben: Japan (with Cai) and Greenland, both completed.
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Tokio', 'Tokio', 'JP', 35.68, 139.69, '2026-05-01', '2026-05-10', 'EUR') returning id, invite_code
) insert into ctx select 'jp', id, invite_code from t;
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Nuuk', 'Nuuk', 'GL', 64.18, -51.72, '2026-06-01', '2026-06-05', 'EUR') returning id, invite_code
) insert into ctx select 'gl', id, invite_code from t;
update public.trips set completed_at = now() where id in (select trip_id from ctx where name in ('jp', 'gl'));

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
select public.join_trip((select code from ctx where name = 'jp'));

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
update public.trips set completed_at = now() where id = (select trip_id from ctx where name = 'pt');

do $$
declare v_count integer;
begin
  -- Ana sees herself and Ben; not Cai (never travelled with her), not the guest.
  select count(*) into v_count from public.passport_leaderboard();
  assert v_count = 2, format('ana sees 2 people, got %s', v_count);
  assert (select countries from public.passport_leaderboard() where display_name = 'ben') = 2,
    'ben: Portugal + Japan (Greenland is a territory)';
  assert (select trips from public.passport_leaderboard() where display_name = 'ben') = 3,
    'ben: 3 completed trips';
  assert (select user_id from public.passport_leaderboard() limit 1) = 'b0000000-0000-4000-8000-00000000000b',
    'best first';
  assert (select is_me from public.passport_leaderboard() where display_name = 'ana'), 'ana is marked as me';
  assert not exists (select 1 from public.passport_leaderboard() where display_name = 'Laura'), 'no guests';
end $$;

-- Ben hides his passport: Ana only sees herself; Ben still sees himself.
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
update public.profiles set passport_public = false where id = 'b0000000-0000-4000-8000-00000000000b';
do $$
begin
  assert exists (select 1 from public.passport_leaderboard() where is_me), 'ben still sees himself';
  assert (select count(*) from public.passport_leaderboard()) = 3, 'ben sees ana, cai and himself';
end $$;

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
do $$
begin
  assert (select count(*) from public.passport_leaderboard()) = 1, 'ben is hidden from ana';
  -- Ana can't switch Ben's setting back on.
  update public.profiles set passport_public = true where id = 'b0000000-0000-4000-8000-00000000000b';
end $$;

-- Dan (stranger) only sees himself.
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-4000-8000-00000000000d","role":"authenticated"}', true);
do $$
begin
  assert (select count(*) from public.passport_leaderboard()) = 1, 'a stranger sees only himself';
end $$;

-- Without a session: refused.
reset role;
set local role anon;
do $$
begin
  begin
    perform public.passport_leaderboard();
    raise exception 'FAIL: anon called the ranking';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
do $$
begin
  assert not (select passport_public from public.profiles where id = 'b0000000-0000-4000-8000-00000000000b'),
    'nobody else changed ben''s setting';
end $$;
select 'all passport checks passed' as result;

rollback;
