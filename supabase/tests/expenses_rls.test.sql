-- =============================================================================
-- RLS and integrity tests for expenses and expense_shares.
--   npx supabase db query --remote --yes -f supabase/tests/expenses_rls.test.sql
-- Everything runs inside a transaction that is rolled back.
-- =============================================================================

begin;
-- The "shares add up" rule is checked at COMMIT. This test never commits, so after each
-- write it runs SET CONSTRAINTS ALL IMMEDIATE to run the pending checks right away.

insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@rls.test'),
  ('c0000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cai@rls.test');

create temp table ctx (key text primary key, id uuid, code text) on commit drop;
grant all on ctx to authenticated, anon;

-- Ana creates two trips; Ben joins the first one.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR')
  returning id, invite_code
)
insert into ctx select 'trip', id, invite_code from t;

with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Otro', 'Roma', 'IT', 41.9, 12.5, '2027-05-01', '2027-05-03', 'EUR')
  returning id
)
insert into ctx select 'other_trip', id, null from t;

with b as (
  insert into public.budget_blocks (trip_id, name, category, amount_minor)
  values ((select id from ctx where key = 'other_trip'), 'Hotel Roma', 'lodging', 1000)
  returning id
)
insert into ctx select 'other_block', id, null from b;

select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select public.join_trip((select code from ctx where key = 'trip'));

-- -----------------------------------------------------------------------------
-- Ana pays a 30 € dinner split between Ana and Ben.
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

insert into ctx
select 'expense', public.save_expense(
  null, (select id from ctx where key = 'trip'), null,
  'a0000000-0000-4000-8000-00000000000a', 'Cena', 3000, 'EUR', 3000, 1, 'equal', '2027-03-12',
  '[{"user_id":"a0000000-0000-4000-8000-00000000000a","share_minor":1500,"weight":1},
    {"user_id":"b0000000-0000-4000-8000-00000000000b","share_minor":1500,"weight":1}]'::jsonb
), null;
set constraints all immediate;
set constraints all deferred;

do $$
begin
  assert (select count(*) from public.expenses) = 1, 'the expense was saved';
  assert (select count(*) from public.expense_shares) = 2, 'with its two shares';
  assert (select created_by from public.expenses) = auth.uid(), 'created_by is the caller';

  begin
    perform public.save_expense(
      null, (select id from ctx where key = 'trip'), null,
      'a0000000-0000-4000-8000-00000000000a', 'Mal sumado', 3000, 'EUR', 3000, 1, 'equal', '2027-03-12',
      '[{"user_id":"a0000000-0000-4000-8000-00000000000a","share_minor":1000,"weight":1}]'::jsonb);
    set constraints all immediate;
    raise exception 'FAIL: shares that do not add up were accepted';
  exception when check_violation then null;
  end;

  begin
    perform public.save_expense(
      null, (select id from ctx where key = 'trip'), null,
      'a0000000-0000-4000-8000-00000000000a', 'Con Cai', 3000, 'EUR', 3000, 1, 'equal', '2027-03-12',
      '[{"user_id":"c0000000-0000-4000-8000-00000000000c","share_minor":3000,"weight":1}]'::jsonb);
    set constraints all immediate;
    raise exception 'FAIL: a share for someone outside the trip was accepted';
  exception when check_violation then null;
  end;

  begin
    perform public.save_expense(
      null, (select id from ctx where key = 'trip'), null,
      'c0000000-0000-4000-8000-00000000000c', 'Pagó Cai', 3000, 'EUR', 3000, 1, 'equal', '2027-03-12',
      '[{"user_id":"a0000000-0000-4000-8000-00000000000a","share_minor":3000,"weight":1}]'::jsonb);
    set constraints all immediate;
    raise exception 'FAIL: a payer outside the trip was accepted';
  exception when check_violation then null;
  end;

  begin
    perform public.save_expense(
      null, (select id from ctx where key = 'trip'), (select id from ctx where key = 'other_block'),
      'a0000000-0000-4000-8000-00000000000a', 'Bloque ajeno', 3000, 'EUR', 3000, 1, 'equal', '2027-03-12',
      '[{"user_id":"a0000000-0000-4000-8000-00000000000a","share_minor":3000,"weight":1}]'::jsonb);
    set constraints all immediate;
    raise exception 'FAIL: a block of another trip was accepted';
  exception when check_violation then null;
  end;

  begin
    delete from public.expense_shares
    where user_id = 'b0000000-0000-4000-8000-00000000000b';
    set constraints all immediate;
    raise exception 'FAIL: deleting one share left the expense unbalanced';
  exception when check_violation then null;
  end;
end $$;

-- -----------------------------------------------------------------------------
-- Ben (member) sees it and can edit it: now he paid and it was 40 €.
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);

do $$
begin
  assert (select count(*) from public.expenses) = 1, 'a member sees the expense';
  assert (select count(*) from public.expense_shares) = 2, 'a member sees the shares';

  perform public.save_expense(
    (select id from ctx where key = 'expense'), (select id from ctx where key = 'trip'), null,
    'b0000000-0000-4000-8000-00000000000b', 'Cena', 4000, 'EUR', 4000, 1, 'equal', '2027-03-12',
    '[{"user_id":"a0000000-0000-4000-8000-00000000000a","share_minor":2000,"weight":1},
      {"user_id":"b0000000-0000-4000-8000-00000000000b","share_minor":2000,"weight":1}]'::jsonb);
  set constraints all immediate;
  set constraints all deferred;
  assert (select trip_amount_minor from public.expenses) = 4000, 'a member can edit an expense';
end $$;

-- -----------------------------------------------------------------------------
-- Cai (stranger) sees nothing and can't add expenses to the trip.
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);

do $$
declare n int;
begin
  assert (select count(*) from public.expenses) = 0, 'a stranger sees no expenses';
  assert (select count(*) from public.expense_shares) = 0, 'a stranger sees no shares';

  update public.expenses set description = 'hacked';
  get diagnostics n = row_count;
  assert n = 0, 'a stranger cannot edit expenses';

  begin
    perform public.save_expense(
      null, (select id from ctx where key = 'trip'), null,
      'c0000000-0000-4000-8000-00000000000c', 'Intruso', 100, 'EUR', 100, 1, 'equal', '2027-03-12',
      '[{"user_id":"c0000000-0000-4000-8000-00000000000c","share_minor":100,"weight":1}]'::jsonb);
    set constraints all immediate;
    raise exception 'FAIL: a stranger added an expense';
  exception when insufficient_privilege or check_violation then null;
  end;
end $$;

-- -----------------------------------------------------------------------------
-- Anonymous visitors can't read or call anything.
-- -----------------------------------------------------------------------------
reset role;
set local role anon;

do $$
begin
  begin
    perform 1 from public.expenses;
    raise exception 'FAIL: anon read expenses';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'all expense checks passed' as result;

rollback;
