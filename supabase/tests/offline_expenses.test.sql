-- =============================================================================
-- Tests for saving an expense twice (offline replay). Everything is rolled back.
--   npx supabase db query --remote --yes -f supabase/tests/offline_expenses.test.sql
-- =============================================================================

begin;

insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('c0000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cai@rls.test');

create temp table ctx (trip uuid, cai_trip uuid) on commit drop;
grant all on ctx to authenticated, anon;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR') returning id
) insert into ctx (trip) select id from t;

do $$
declare
  v_id uuid := 'e0000000-0000-4000-8000-0000000000e1';
  v_shares jsonb := jsonb_build_array(jsonb_build_object(
    'user_id', 'a0000000-0000-4000-8000-00000000000a', 'share_minor', 1200, 'weight', 1));
begin
  -- Sent twice with the same id (the phone's id): one expense.
  perform public.save_expense(v_id, (select trip from ctx), null,
    'a0000000-0000-4000-8000-00000000000a', 'Café', 1200, 'EUR', 1200, 1, 'equal', '2027-03-12', v_shares);
  perform public.save_expense(v_id, (select trip from ctx), null,
    'a0000000-0000-4000-8000-00000000000a', 'Café', 1200, 'EUR', 1200, 1, 'equal', '2027-03-12', v_shares);
  set constraints all immediate;
  set constraints all deferred;
  assert (select count(*) from public.expenses where id = v_id) = 1, 'no duplicate';
  assert (select count(*) from public.expense_shares where expense_id = v_id) = 1, 'no duplicate shares';
  assert (select id from public.expenses where id = v_id) = v_id, 'the phone''s id is kept';

  -- Without an id the database still picks one.
  perform public.save_expense(null, (select trip from ctx), null,
    'a0000000-0000-4000-8000-00000000000a', 'Pan', 300, 'EUR', 300, 1, 'equal', '2027-03-12',
    jsonb_build_array(jsonb_build_object(
      'user_id', 'a0000000-0000-4000-8000-00000000000a', 'share_minor', 300, 'weight', 1)));
  assert (select count(*) from public.expenses) = 2, 'a second expense';
end $$;

-- Cai can't overwrite Ana's expense by reusing its id in his own trip.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Roma', 'Roma', 'IT', 41.9, 12.5, '2027-04-01', '2027-04-03', 'EUR') returning id
) update ctx set cai_trip = (select id from t);

do $$
begin
  begin
    perform public.save_expense('e0000000-0000-4000-8000-0000000000e1', (select cai_trip from ctx), null,
      'c0000000-0000-4000-8000-00000000000c', 'Robado', 1, 'EUR', 1, 1, 'equal', '2027-04-01',
      jsonb_build_array(jsonb_build_object(
        'user_id', 'c0000000-0000-4000-8000-00000000000c', 'share_minor', 1, 'weight', 1)));
    raise exception 'FAIL: reused someone else''s expense id';
  exception when unique_violation then null;
  end;
end $$;

reset role;
do $$
begin
  assert (select description from public.expenses where id = 'e0000000-0000-4000-8000-0000000000e1') = 'Café',
    'Ana''s expense is untouched';
end $$;

select 'all offline expense checks passed' as result;

rollback;
