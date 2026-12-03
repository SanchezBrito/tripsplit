-- =============================================================================
-- Tests for profiles.paypal_username. Everything is rolled back.
--   npx supabase db query --remote --yes -f supabase/tests/paypal.test.sql
-- =============================================================================

begin;

insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@rls.test'),
  ('c0000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cai@rls.test');

create temp table ctx (code text) on commit drop;
grant all on ctx to authenticated, anon;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR') returning invite_code
) insert into ctx select invite_code from t;

do $$
begin
  update public.profiles set paypal_username = 'AnaViaja' where id = 'a0000000-0000-4000-8000-00000000000a';
  assert (select paypal_username from public.profiles where id = 'a0000000-0000-4000-8000-00000000000a') = 'AnaViaja',
    'I set my own username';
  begin
    update public.profiles set paypal_username = 'ana@mail.com' where id = 'a0000000-0000-4000-8000-00000000000a';
    raise exception 'FAIL: saved an email as username';
  exception when check_violation then null;
  end;
  begin
    update public.profiles set paypal_username = 'https://evil.com' where id = 'a0000000-0000-4000-8000-00000000000a';
    raise exception 'FAIL: saved a link as username';
  exception when check_violation then null;
  end;
end $$;

-- Ben joins: he can read Ana's username but not change it.
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select public.join_trip((select code from ctx));
do $$
begin
  assert (select paypal_username from public.profiles where id = 'a0000000-0000-4000-8000-00000000000a') = 'AnaViaja',
    'trip mates read it';
  update public.profiles set paypal_username = 'BenRobs' where id = 'a0000000-0000-4000-8000-00000000000a';
end $$;

-- Cai (stranger) can't read it.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
do $$
begin
  assert not exists (select 1 from public.profiles where id = 'a0000000-0000-4000-8000-00000000000a'),
    'strangers do not see it';
end $$;

reset role;
do $$
begin
  assert (select paypal_username from public.profiles where id = 'a0000000-0000-4000-8000-00000000000a') = 'AnaViaja',
    'nobody else changed it';
end $$;
select 'all paypal checks passed' as result;

rollback;
