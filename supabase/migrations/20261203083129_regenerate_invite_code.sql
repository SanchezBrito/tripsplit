-- =============================================================================
-- The organiser can replace the invite code: the old one stops working.
--
-- SECURITY DEFINER because invite_code has no update privilege for the app (nobody may
-- choose their own code). It is safe because it checks that the caller owns the trip,
-- always generates a random code, and only returns the new code.
-- =============================================================================

create function public.regenerate_invite_code(p_trip_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
begin
  if (select auth.uid()) is null or not private.is_trip_owner(p_trip_id) then
    raise exception 'only the organiser can change the invite code' using errcode = '42501';
  end if;

  update public.trips
  set invite_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))
  where id = p_trip_id
  returning invite_code into v_code;

  return v_code;
end;
$$;

revoke execute on function public.regenerate_invite_code(uuid) from public, anon;
grant execute on function public.regenerate_invite_code(uuid) to authenticated;
