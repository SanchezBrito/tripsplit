-- =============================================================================
-- RLS tests for trips, trip_members, budget_blocks and profiles.
--
-- Run against the linked project (everything is rolled back, nothing is kept):
--   npx supabase db query --remote --yes -f supabase/tests/trips_rls.test.sql
-- Each check is an ASSERT: if one fails, the script stops with its message.
-- =============================================================================

begin;

-- Three fake users. The sign-up trigger creates their profiles.
insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@rls.test'),
  ('c0000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cai@rls.test');

create temp table ctx (trip uuid, code text) on commit drop;
grant all on ctx to authenticated, anon;

-- -----------------------------------------------------------------------------
-- Ana creates a trip and a budget block.
-- -----------------------------------------------------------------------------
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

with created as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR')
  returning id, invite_code
)
insert into ctx select id, invite_code from created;

insert into public.budget_blocks (trip_id, name, category, amount_minor)
values ((select trip from ctx), 'Hotel', 'lodging', 60000);

do $$
begin
  assert (select count(*) from public.trip_members where trip_id = (select trip from ctx)) = 1,
    'the creator is added as a member';
  assert (select role from public.trip_members where user_id = auth.uid()) = 'owner',
    'the creator is the owner';
  assert (select char_length(code) from ctx) = 10, 'an invite code is generated';
end $$;

-- Ana can't set the owner or the invite code herself (column privileges).
do $$
begin
  begin
    insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency, invite_code)
    values ('X', 'X', 'PT', 0, 0, '2027-01-01', '2027-01-02', 'EUR', 'CHOSEN');
    raise exception 'FAIL: client chose the invite code';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
    values ('X', 'X', 'PT', 0, 0, '2027-01-05', '2027-01-01', 'EUR');
    raise exception 'FAIL: end date before start date was accepted';
  exception when check_violation then null;
  end;
end $$;

-- -----------------------------------------------------------------------------
-- Ben is a stranger: he sees nothing and can change nothing.
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);

do $$
declare n int;
begin
  assert (select count(*) from public.trips) = 0, 'a stranger sees no trips';
  assert (select count(*) from public.trip_members) = 0, 'a stranger sees no members';
  assert (select count(*) from public.budget_blocks) = 0, 'a stranger sees no blocks';
  assert (select count(*) from public.profiles where id <> auth.uid()) = 0,
    'a stranger sees no other profiles';

  update public.trips set name = 'hacked' where id = (select trip from ctx);
  get diagnostics n = row_count;
  assert n = 0, 'a stranger cannot rename the trip';

  delete from public.trips where id = (select trip from ctx);
  get diagnostics n = row_count;
  assert n = 0, 'a stranger cannot delete the trip';

  begin
    insert into public.budget_blocks (trip_id, name, category, amount_minor)
    values ((select trip from ctx), 'x', 'food', 1);
    raise exception 'FAIL: a stranger added a block';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.trip_members (trip_id, user_id) values ((select trip from ctx), auth.uid());
    raise exception 'FAIL: a stranger inserted himself as a member';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.join_trip('WRONGCODE1');
    raise exception 'FAIL: a wrong invite code worked';
  exception when no_data_found then null;
  end;
end $$;

-- -----------------------------------------------------------------------------
-- Ben joins with the invite code: now he is a member, but not the owner.
-- -----------------------------------------------------------------------------
select public.join_trip(lower((select code from ctx)));

do $$
declare n int;
begin
  assert (select count(*) from public.trips) = 1, 'a member sees the trip';
  assert (select count(*) from public.trip_members) = 2, 'a member sees the other members';
  assert (select count(*) from public.profiles) = 2, 'a member sees the profiles of trip mates';
  assert (select count(*) from public.budget_blocks) = 1, 'a member sees the budget';

  insert into public.budget_blocks (trip_id, name, category, amount_minor)
  values ((select trip from ctx), 'Comida', 'food', 30000);
  update public.budget_blocks set amount_minor = 65000 where name = 'Hotel';
  get diagnostics n = row_count;
  assert n = 1, 'a member can edit the budget';

  update public.trips set name = 'mine now' where id = (select trip from ctx);
  get diagnostics n = row_count;
  assert n = 0, 'a member cannot edit the trip details';

  delete from public.trips where id = (select trip from ctx);
  get diagnostics n = row_count;
  assert n = 0, 'a member cannot delete the trip';

  begin
    update public.trip_members set role = 'owner' where user_id = auth.uid();
    raise exception 'FAIL: a member promoted himself to owner';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.budget_blocks set trip_id = gen_random_uuid() where name = 'Comida';
    raise exception 'FAIL: a block was moved to another trip';
  exception when insufficient_privilege then null;
  end;
end $$;

-- -----------------------------------------------------------------------------
-- Cai is still a stranger: he can't see Ben or Ana.
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);

do $$
begin
  assert (select count(*) from public.profiles where id <> auth.uid()) = 0,
    'people outside the trip stay invisible';
end $$;

-- -----------------------------------------------------------------------------
-- Ana (owner) edits the trip; she can't remove her own owner row.
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

do $$
declare n int;
begin
  update public.trips set name = 'Lisboa 2027' where id = (select trip from ctx);
  get diagnostics n = row_count;
  assert n = 1, 'the owner can edit the trip';

  delete from public.trip_members where user_id = auth.uid();
  get diagnostics n = row_count;
  assert n = 0, 'the owner cannot leave without deleting the trip';
end $$;

-- -----------------------------------------------------------------------------
-- Ben leaves the trip and loses access.
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);

do $$
declare n int;
begin
  delete from public.trip_members where user_id = auth.uid();
  get diagnostics n = row_count;
  assert n = 1, 'a member can leave';
  assert (select count(*) from public.trips) = 0, 'after leaving, the trip is hidden again';
end $$;

-- -----------------------------------------------------------------------------
-- Anonymous visitors can't even ask.
-- -----------------------------------------------------------------------------
reset role;
set local role anon;

do $$
begin
  begin
    perform 1 from public.trips;
    raise exception 'FAIL: anon read trips';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.join_trip('ANY');
    raise exception 'FAIL: anon called join_trip';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'all RLS checks passed' as result;

rollback;
