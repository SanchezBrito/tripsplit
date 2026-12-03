begin;
insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@rls.test');
create temp table ctx (trip uuid, code text) on commit drop;
grant all on ctx to authenticated, anon;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR') returning id, invite_code
) insert into ctx select id, invite_code from t;
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select public.join_trip((select code from ctx));
do $$
begin
  begin
    perform public.regenerate_invite_code((select trip from ctx));
    raise exception 'FAIL: a member changed the code';
  exception when insufficient_privilege then null;
  end;
end $$;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
do $$
declare v text;
begin
  v := public.regenerate_invite_code((select trip from ctx));
  assert v <> (select code from ctx) and char_length(v) = 10, 'the owner gets a new code';
end $$;
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
do $$
begin
  delete from public.trip_members where user_id = auth.uid();
  begin
    perform public.join_trip((select code from ctx));
    raise exception 'FAIL: the old code still works';
  exception when no_data_found then null;
  end;
end $$;
reset role;
select 'all invite code checks passed' as result;
rollback;
