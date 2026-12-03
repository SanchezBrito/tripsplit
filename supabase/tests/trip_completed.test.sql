-- =============================================================================
-- Tests for completing a trip. Everything is rolled back.
-- =============================================================================

begin;

insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@rls.test');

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

-- Ben (member) cannot complete it: RLS hides the row from the update.
do $$
begin
  update public.trips set completed_at = now() where id = (select trip from ctx);
  assert (select completed_at from public.trips where id = (select trip from ctx)) is null,
    'a member completed the trip';
end $$;

select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
do $$
begin
  update public.trips set completed_at = now() where id = (select trip from ctx);
  assert (select completed_at from public.trips where id = (select trip from ctx)) is not null,
    'the owner completes the trip';

  begin
    update public.trips set completed_at = now() + interval '1 day' where id = (select trip from ctx);
    raise exception 'FAIL: completed in the future';
  exception when check_violation then null;
  end;

  update public.trips set completed_at = null where id = (select trip from ctx);
  assert (select completed_at from public.trips where id = (select trip from ctx)) is null,
    'the owner reopens the trip';
end $$;

reset role;
select 'all trip completed checks passed' as result;

rollback;
