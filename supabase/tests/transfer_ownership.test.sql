-- =============================================================================
-- Tests for transfer_trip_ownership(). Everything is rolled back.
-- =============================================================================

begin;

insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@rls.test'),
  ('c0000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cai@rls.test');

create temp table ctx (trip uuid, code text) on commit drop;
grant all on ctx to authenticated, anon;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR') returning id, invite_code
) insert into ctx select id, invite_code from t;

select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select public.join_trip((select code from ctx));

-- Ben (member) can't take the trip.
do $$
begin
  begin
    perform public.transfer_trip_ownership((select trip from ctx), 'b0000000-0000-4000-8000-00000000000b');
    raise exception 'FAIL: a member took the trip';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
do $$
begin
  begin
    perform public.transfer_trip_ownership((select trip from ctx), 'c0000000-0000-4000-8000-00000000000c');
    raise exception 'FAIL: handed to someone outside the trip';
  exception when check_violation then null;
  end;

  perform public.transfer_trip_ownership((select trip from ctx), 'b0000000-0000-4000-8000-00000000000b');
  assert (select role from public.trip_members where trip_id = (select trip from ctx)
          and user_id = 'b0000000-0000-4000-8000-00000000000b') = 'owner', 'Ben is the organiser';
  assert (select role from public.trip_members where trip_id = (select trip from ctx)
          and user_id = 'a0000000-0000-4000-8000-00000000000a') = 'member', 'Ana is a member';
  assert not private.is_trip_owner((select trip from ctx)), 'Ana lost the owner rights';
end $$;

reset role;
select 'all transfer ownership checks passed' as result;

rollback;
