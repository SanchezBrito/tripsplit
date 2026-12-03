-- =============================================================================
-- Tests for "mark as paid" (settle_debt). Everything is rolled back.
--   npx supabase db query --remote --yes -f supabase/tests/settlements_rls.test.sql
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
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR')
  returning id, invite_code
)
insert into ctx select id, invite_code from t;

select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select public.join_trip((select code from ctx));

-- Ben pays Ana 15 €.
do $$
begin
  perform public.settle_debt((select trip from ctx),
    'b0000000-0000-4000-8000-00000000000b', 'a0000000-0000-4000-8000-00000000000a', 1500);
  set constraints all immediate;
  set constraints all deferred;
  assert (select count(*) from public.expenses where kind = 'settlement') = 1, 'a member records a payment';
  assert (select share_minor from public.expense_shares) = 1500, 'the receiver gets the whole amount';

  begin
    perform public.settle_debt((select trip from ctx),
      'b0000000-0000-4000-8000-00000000000b', 'b0000000-0000-4000-8000-00000000000b', 100);
    raise exception 'FAIL: someone paid themselves';
  exception when check_violation then null;
  end;

  begin
    perform public.settle_debt((select trip from ctx),
      'b0000000-0000-4000-8000-00000000000b', 'c0000000-0000-4000-8000-00000000000c', 100);
    set constraints all immediate;
    raise exception 'FAIL: paid someone outside the trip';
  exception when check_violation then null;
  end;
end $$;

-- Cai (stranger) can't record payments in the trip.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
do $$
begin
  begin
    perform public.settle_debt((select trip from ctx),
      'a0000000-0000-4000-8000-00000000000a', 'b0000000-0000-4000-8000-00000000000b', 100);
    raise exception 'FAIL: a stranger recorded a payment';
  exception when insufficient_privilege or check_violation or no_data_found then null;
  end;
end $$;

reset role;
set local role anon;
do $$
begin
  begin
    perform public.settle_debt(gen_random_uuid(), gen_random_uuid(), gen_random_uuid(), 1);
    raise exception 'FAIL: anon called settle_debt';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'all settlement checks passed' as result;

rollback;
