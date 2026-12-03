-- =============================================================================
-- The organiser hands the trip over to another member (and becomes a normal member).
--
-- SECURITY DEFINER because nobody has update rights on trip_members.role (members must
-- not promote themselves). Safe: it checks the caller is the organiser and the new
-- organiser is already a member of that trip.
-- =============================================================================

create function public.transfer_trip_ownership(p_trip_id uuid, p_new_owner uuid)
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
    select 1 from public.trip_members m where m.trip_id = p_trip_id and m.user_id = p_new_owner
  ) then
    raise exception 'the new organiser must be another member' using errcode = '23514';
  end if;

  -- One owner per trip (unique index): demote first, then promote.
  update public.trip_members set role = 'member' where trip_id = p_trip_id and user_id = v_uid;
  update public.trip_members set role = 'owner' where trip_id = p_trip_id and user_id = p_new_owner;
  update public.trips set created_by = p_new_owner where id = p_trip_id;
end;
$$;

revoke execute on function public.transfer_trip_ownership(uuid, uuid) from public, anon;
grant execute on function public.transfer_trip_ownership(uuid, uuid) to authenticated;
