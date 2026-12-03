-- =============================================================================
-- Tests for delete_my_account(). Everything is rolled back.
-- =============================================================================

begin;

insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@rls.test');

create temp table ctx (shared uuid, solo uuid, code text) on commit drop;
grant all on ctx to authenticated, anon;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR') returning id, invite_code
) insert into ctx (shared, code) select id, invite_code from t;
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Solo', 'Roma', 'IT', 41.9, 12.5, '2027-04-01', '2027-04-02', 'EUR') returning id
) update ctx set solo = (select id from t);

select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select public.join_trip((select code from ctx));

-- Ana paid 30 € shared with Ben.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
select public.save_expense(null, (select shared from ctx), null, 'a0000000-0000-4000-8000-00000000000a',
  'Cena', 3000, 'EUR', 3000, 1, 'equal', '2027-03-13',
  '[{"user_id":"a0000000-0000-4000-8000-00000000000a","share_minor":1500,"weight":1},
    {"user_id":"b0000000-0000-4000-8000-00000000000b","share_minor":1500,"weight":1}]'::jsonb);

select public.delete_my_account();

reset role;
do $$
begin
  assert not exists (select 1 from auth.users where id = 'a0000000-0000-4000-8000-00000000000a'), 'login deleted';
  assert (select display_name from public.profiles where id = 'a0000000-0000-4000-8000-00000000000a') = '-', 'profile anonymised';
  assert not exists (select 1 from public.trips where id = (select solo from ctx)), 'solo trip deleted';
  assert exists (select 1 from public.trips where id = (select shared from ctx)), 'shared trip kept';
  assert (select role from public.trip_members where trip_id = (select shared from ctx)
          and user_id = 'b0000000-0000-4000-8000-00000000000b') = 'owner', 'Ben is the new organiser';
  assert (select created_by from public.trips where id = (select shared from ctx)) = 'b0000000-0000-4000-8000-00000000000b', 'created_by moved';
  assert not exists (select 1 from public.trip_members where user_id = 'a0000000-0000-4000-8000-00000000000a'), 'Ana left every trip';
  assert (select count(*) from public.expenses where trip_id = (select shared from ctx)) = 1, 'the expense stays for the group';
end $$;

set local role anon;
do $$
begin
  begin
    perform public.delete_my_account();
    raise exception 'FAIL: anon called delete_my_account';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'all delete account checks passed' as result;

rollback;
