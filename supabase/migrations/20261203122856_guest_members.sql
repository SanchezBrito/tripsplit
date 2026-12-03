-- =============================================================================
-- Guests: people in a trip who don't have an account (yet).
--
-- A guest is a profile without a login, tied to one trip (profiles.guest_trip_id).
-- Because expenses, shares and balances point at profiles, guests can pay and owe
-- like anyone else with no other change. When the trip is deleted, its guests go too.
--
-- Nobody writes guest rows directly: three functions do it, each checking that the
-- caller is a member of the guest's trip.
--   add_guest      any member adds someone by name
--   rename_guest   any member fixes the name
--   claim_guest    a member with an account says "that guest is me": the guest's
--                  expenses and shares become theirs and the guest disappears
-- Removing a guest uses the existing rule: the organiser removes members.
-- =============================================================================

alter table public.profiles
  add column guest_trip_id uuid references public.trips (id) on delete cascade;

comment on column public.profiles.guest_trip_id is
  'Set for guests (no account): the only trip they belong to. Null for real users.';

create index profiles_guest_trip_id_idx on public.profiles (guest_trip_id)
  where guest_trip_id is not null;

-- At most this many guests per trip: enough for any group, and no way to flood a trip.
create function private.max_guests_per_trip()
returns integer
language sql
immutable
set search_path = ''
as $$ select 20 $$;

revoke execute on function private.max_guests_per_trip() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- add_guest(trip, name) -> the guest's id
-- SECURITY DEFINER: members can't insert profiles or trip_members directly (on purpose).
-- Safe: the caller must be a member of that trip; the name is trimmed and checked.
-- -----------------------------------------------------------------------------

create function public.add_guest(p_trip_id uuid, p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text := trim(coalesce(p_name, ''));
  v_id uuid := gen_random_uuid();
begin
  if v_uid is null or not private.is_trip_member(p_trip_id) then
    raise exception 'only members can add people to the trip' using errcode = '42501';
  end if;
  if char_length(v_name) not between 1 and 50 then
    raise exception 'invalid name' using errcode = '23514';
  end if;
  if (
    select count(*)
    from public.trip_members m
    join public.profiles p on p.id = m.user_id
    where m.trip_id = p_trip_id and p.guest_trip_id is not null
  ) >= private.max_guests_per_trip() then
    raise exception 'too many guests' using errcode = '23514';
  end if;

  insert into public.profiles (id, display_name, guest_trip_id) values (v_id, v_name, p_trip_id);
  insert into public.trip_members (trip_id, user_id, role) values (p_trip_id, v_id, 'member');
  return v_id;
end;
$$;

revoke execute on function public.add_guest(uuid, text) from public, anon;
grant execute on function public.add_guest(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- rename_guest(guest, name)
-- SECURITY DEFINER: a guest's profile belongs to nobody, so "update own" doesn't apply.
-- Safe: only guests (never real users) and only by members of the guest's trip.
-- -----------------------------------------------------------------------------

create function public.rename_guest(p_guest_id uuid, p_name text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trip uuid;
  v_name text := trim(coalesce(p_name, ''));
begin
  select p.guest_trip_id into v_trip from public.profiles p where p.id = p_guest_id;
  if v_trip is null or (select auth.uid()) is null or not private.is_trip_member(v_trip) then
    raise exception 'guest not found' using errcode = '42501';
  end if;
  if char_length(v_name) not between 1 and 50 then
    raise exception 'invalid name' using errcode = '23514';
  end if;
  update public.profiles set display_name = v_name where id = p_guest_id;
end;
$$;

revoke execute on function public.rename_guest(uuid, text) from public, anon;
grant execute on function public.rename_guest(uuid, text) to authenticated;

-- -----------------------------------------------------------------------------
-- claim_guest(guest): "that guest is me".
-- SECURITY DEFINER: it rewrites the guest's expenses and shares, which may have been
-- added by others. Safe: the caller must be a real user and a member of the guest's
-- trip, and only that guest's rows (which only exist in that trip) are touched.
-- The balances don't change: the same amounts simply move to the caller.
-- -----------------------------------------------------------------------------

create function public.claim_guest(p_guest_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_trip uuid;
begin
  select p.guest_trip_id into v_trip from public.profiles p where p.id = p_guest_id;
  if v_trip is null or v_uid is null or not private.is_trip_member(v_trip) then
    raise exception 'guest not found' using errcode = '42501';
  end if;
  if exists (select 1 from public.profiles p where p.id = v_uid and p.guest_trip_id is not null) then
    raise exception 'guests cannot claim guests' using errcode = '42501';
  end if;

  -- Shares: where both of us were in the same expense, add the guest's part to mine.
  update public.expense_shares mine
  set share_minor = mine.share_minor + theirs.share_minor,
      weight = mine.weight + theirs.weight
  from public.expense_shares theirs
  where theirs.user_id = p_guest_id
    and mine.expense_id = theirs.expense_id
    and mine.user_id = v_uid;

  delete from public.expense_shares s
  where s.user_id = p_guest_id
    and exists (
      select 1 from public.expense_shares mine
      where mine.expense_id = s.expense_id and mine.user_id = v_uid
    );

  update public.expense_shares set user_id = v_uid where user_id = p_guest_id;
  update public.expenses set paid_by = v_uid where paid_by = p_guest_id;

  -- A payment between the guest and me is now a payment to myself: it means nothing.
  delete from public.expenses e
  where e.trip_id = v_trip
    and e.kind = 'settlement'
    and e.paid_by = v_uid
    and not exists (
      select 1 from public.expense_shares s where s.expense_id = e.id and s.user_id <> v_uid
    );

  delete from public.trip_members where trip_id = v_trip and user_id = p_guest_id;
  delete from public.profiles where id = p_guest_id;
end;
$$;

revoke execute on function public.claim_guest(uuid) from public, anon;
grant execute on function public.claim_guest(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- A guest can never organise a trip: they can't sign in to do it.
-- -----------------------------------------------------------------------------

create or replace function public.transfer_trip_ownership(p_trip_id uuid, p_new_owner uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or not private.is_trip_owner(p_trip_id) then
    raise exception 'only the organiser can hand the trip over' using errcode = '42501';
  end if;
  if p_new_owner = v_uid or not exists (
    select 1
    from public.trip_members m
    join public.profiles p on p.id = m.user_id
    where m.trip_id = p_trip_id and m.user_id = p_new_owner and p.guest_trip_id is null
  ) then
    raise exception 'the new organiser must be another member with an account'
      using errcode = '23514';
  end if;

  update public.trip_members set role = 'member' where trip_id = p_trip_id and user_id = v_uid;
  update public.trip_members set role = 'owner' where trip_id = p_trip_id and user_id = p_new_owner;
  update public.trips set created_by = p_new_owner where id = p_trip_id;
end;
$$;

-- Deleting my account: my trips go to the first member *with an account*. If only
-- guests are left, the trip is deleted (and its guests with it).
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_trip record;
  v_next uuid;
begin
  if v_uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  for v_trip in
    select m.trip_id from public.trip_members m where m.user_id = v_uid and m.role = 'owner'
  loop
    v_next := null;
    select m.user_id into v_next
    from public.trip_members m
    join public.profiles p on p.id = m.user_id
    where m.trip_id = v_trip.trip_id and m.user_id <> v_uid and p.guest_trip_id is null
    order by m.joined_at, m.user_id
    limit 1;

    if v_next is null then
      delete from public.trips where id = v_trip.trip_id;
    else
      delete from public.trip_members where trip_id = v_trip.trip_id and user_id = v_uid;
      update public.trip_members set role = 'owner'
        where trip_id = v_trip.trip_id and user_id = v_next;
      update public.trips set created_by = v_next where id = v_trip.trip_id;
    end if;
  end loop;

  delete from public.trip_members where user_id = v_uid;
  delete from public.message_reactions where user_id = v_uid;
  delete from public.receipt_scans where user_id = v_uid;

  update public.profiles
  set display_name = '-', avatar_url = null, preferred_language = 'es', preferred_currency = 'EUR'
  where id = v_uid;

  delete from auth.users where id = v_uid;
end;
$$;
