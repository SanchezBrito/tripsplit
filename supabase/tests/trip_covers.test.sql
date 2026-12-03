-- =============================================================================
-- Tests for trip cover photos (Storage policies + path check). Everything is rolled back.
-- Objects are inserted as rows in storage.objects, which is what the policies guard.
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
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR') returning id, invite_code
) insert into ctx select id, invite_code from t;

select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select public.join_trip((select code from ctx));

-- Ana (owner) uploads and sets the cover.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
do $$
declare v_path text := (select trip from ctx)::text || '/11111111-1111-4111-8111-111111111111.jpg';
begin
  insert into storage.objects (bucket_id, name, owner_id) values ('trip-covers', v_path, auth.uid()::text);
  update public.trips set cover_photo_path = v_path where id = (select trip from ctx);
  assert (select cover_photo_path from public.trips where id = (select trip from ctx)) = v_path, 'owner sets the cover';

  begin
    update public.trips set cover_photo_path = 'other-trip/11111111-1111-4111-8111-111111111111.jpg'
      where id = (select trip from ctx);
    raise exception 'FAIL: cover path outside the trip folder';
  exception when check_violation then null;
  end;
end $$;

-- Ben (member) sees it but can't upload.
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
do $$
begin
  assert (select count(*) from storage.objects where bucket_id = 'trip-covers') = 1, 'a member sees the cover';
  begin
    insert into storage.objects (bucket_id, name, owner_id)
      values ('trip-covers', (select trip from ctx)::text || '/22222222-2222-4222-8222-222222222222.jpg', auth.uid()::text);
    raise exception 'FAIL: a member uploaded a cover';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Cai (stranger) sees nothing and can't upload.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
do $$
begin
  assert (select count(*) from storage.objects where bucket_id = 'trip-covers') = 0, 'a stranger sees no covers';
  begin
    insert into storage.objects (bucket_id, name, owner_id)
      values ('trip-covers', 'not-a-trip/x.jpg', auth.uid()::text);
    raise exception 'FAIL: malformed path accepted';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'all trip cover checks passed' as result;

rollback;
