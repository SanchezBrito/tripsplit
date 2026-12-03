-- =============================================================================
-- Tests for guests (people without an account). Everything is rolled back.
--   npx supabase db query --remote --yes -f supabase/tests/guests.test.sql
-- =============================================================================

begin;

insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@rls.test'),
  ('c0000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cai@rls.test');

create temp table ctx (trip uuid, code text, laura uuid, marta uuid) on commit drop;
grant all on ctx to authenticated, anon;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR')
  returning id, invite_code
)
insert into ctx (trip, code) select id, invite_code from t;

-- Ana (organiser) adds two guests.
update ctx set laura = public.add_guest((select trip from ctx), '  Laura  '),
               marta = public.add_guest((select trip from ctx), 'Marta');

do $$
begin
  assert (select display_name from public.profiles where id = (select laura from ctx)) = 'Laura',
    'the name is trimmed';
  assert (select guest_trip_id from public.profiles where id = (select laura from ctx)) = (select trip from ctx),
    'the guest belongs to the trip';
  assert exists (select 1 from public.trip_members where user_id = (select laura from ctx) and role = 'member'),
    'the guest is a member';

  begin
    perform public.add_guest((select trip from ctx), '   ');
    raise exception 'FAIL: empty guest name';
  exception when check_violation then null;
  end;

  -- An expense paid by Laura, split between Laura and Ana; and Laura pays Ana back 10 €.
  perform public.save_expense(null, (select trip from ctx), null, (select laura from ctx), 'Cena',
    6000, 'EUR', 6000, 1, 'equal', '2027-03-12',
    jsonb_build_array(
      jsonb_build_object('user_id', (select laura from ctx), 'share_minor', 3000, 'weight', 1),
      jsonb_build_object('user_id', 'a0000000-0000-4000-8000-00000000000a', 'share_minor', 3000, 'weight', 1)));
  perform public.settle_debt((select trip from ctx), (select laura from ctx),
    'a0000000-0000-4000-8000-00000000000a', 1000);
  set constraints all immediate;
  set constraints all deferred;

  -- Guests can't organise trips.
  begin
    perform public.transfer_trip_ownership((select trip from ctx), (select laura from ctx));
    raise exception 'FAIL: handed the trip to a guest';
  exception when check_violation then null;
  end;
end $$;

-- Ben joins and sees the guests; he renames Marta.
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select public.join_trip((select code from ctx));
do $$
begin
  assert (select count(*) from public.profiles where guest_trip_id = (select trip from ctx)) = 2,
    'members see the guests';
  perform public.rename_guest((select marta from ctx), 'Marta G.');
  assert (select display_name from public.profiles where id = (select marta from ctx)) = 'Marta G.',
    'a member renames a guest';
  begin
    perform public.rename_guest('a0000000-0000-4000-8000-00000000000a', 'Hacked');
    raise exception 'FAIL: renamed a real user';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Cai (stranger) can't add, rename, claim or even see the guests.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
do $$
begin
  assert (select count(*) from public.profiles where guest_trip_id is not null) = 0,
    'strangers do not see guests';
  begin
    perform public.add_guest((select trip from ctx), 'Intruso');
    raise exception 'FAIL: a stranger added a guest';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.rename_guest((select laura from ctx), 'Hacked');
    raise exception 'FAIL: a stranger renamed a guest';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.claim_guest((select laura from ctx));
    raise exception 'FAIL: a stranger claimed a guest';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Ana says "Laura is me"? No: Ben claims Laura. Laura's expenses become Ben's.
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
do $$
begin
  perform public.claim_guest((select laura from ctx));
  set constraints all immediate;
  set constraints all deferred;

  assert not exists (select 1 from public.profiles where id = (select laura from ctx)), 'the guest is gone';
  assert not exists (select 1 from public.trip_members where user_id = (select laura from ctx)),
    'the guest left the trip';
  assert (select paid_by from public.expenses where description = 'Cena')
    = 'b0000000-0000-4000-8000-00000000000b', 'Ben paid the dinner';
  assert (select share_minor from public.expense_shares s join public.expenses e on e.id = s.expense_id
          where e.description = 'Cena' and s.user_id = 'b0000000-0000-4000-8000-00000000000b') = 3000,
    'Ben has Laura''s share';
  assert (select paid_by from public.expenses where kind = 'settlement')
    = 'b0000000-0000-4000-8000-00000000000b', 'Laura''s payment to Ana is now Ben''s';
end $$;

-- Ana claims Marta, who has no expenses, while also being in the trip: fine.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
do $$
begin
  -- An expense where both Ana and Marta have a share: after the claim, Ana has both parts.
  perform public.save_expense(null, (select trip from ctx), null, 'a0000000-0000-4000-8000-00000000000a', 'Taxi',
    2000, 'EUR', 2000, 1, 'equal', '2027-03-13',
    jsonb_build_array(
      jsonb_build_object('user_id', (select marta from ctx), 'share_minor', 1000, 'weight', 1),
      jsonb_build_object('user_id', 'a0000000-0000-4000-8000-00000000000a', 'share_minor', 1000, 'weight', 1)));
  -- Marta pays Ana back: after the claim it would be Ana paying herself, so it is removed.
  perform public.settle_debt((select trip from ctx), (select marta from ctx),
    'a0000000-0000-4000-8000-00000000000a', 1000);
  perform public.claim_guest((select marta from ctx));
  set constraints all immediate;
  set constraints all deferred;

  assert (select share_minor from public.expense_shares s join public.expenses e on e.id = s.expense_id
          where e.description = 'Taxi') = 2000, 'shares in the same expense are added up';
  assert (select count(*) from public.expenses where kind = 'settlement') = 1,
    'a payment to oneself is removed';
end $$;

reset role;
set local role anon;
do $$
begin
  begin
    perform public.add_guest(gen_random_uuid(), 'X');
    raise exception 'FAIL: anon added a guest';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'all guest checks passed' as result;

rollback;
