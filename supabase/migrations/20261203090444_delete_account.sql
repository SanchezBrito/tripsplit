-- =============================================================================
-- Delete my account.
--
-- Shared trips must not lose data because one person leaves for good, so:
--   * Trips I organise with other people: the person who joined first becomes organiser.
--   * Trips where I'm alone: deleted.
--   * I leave every trip. My expenses and messages stay for the group (shown as
--     "former member"), so the balances don't change under anyone's feet.
--   * My profile becomes an anonymous placeholder (no name, avatar or preferences),
--     and my login (auth.users: email, password) is deleted.
--
-- For the placeholder to survive, profiles no longer cascade from auth.users.
-- =============================================================================

alter table public.profiles drop constraint profiles_id_fkey;

-- SECURITY DEFINER: it must delete from auth.users and update rows the caller can't.
-- It only ever acts on the caller (auth.uid()); there are no parameters.
create function public.delete_my_account()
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
    select m.user_id into v_next
    from public.trip_members m
    where m.trip_id = v_trip.trip_id and m.user_id <> v_uid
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

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
