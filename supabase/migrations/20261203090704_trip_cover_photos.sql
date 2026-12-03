-- =============================================================================
-- Own cover photo for a trip (instead of the automatic Wikimedia one).
--
-- Files live in the private Storage bucket "trip-covers" as "<trip id>/<random>.jpg".
--   * Members of the trip can see them (through short-lived signed URLs).
--   * Only the organiser can upload, replace or delete them.
--   * JPEG/PNG/WebP up to 5 MB (the app sends ~200 KB JPEGs).
-- trips.cover_photo_path says which file is the cover; null = automatic photo.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('trip-covers', 'trip-covers', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

alter table public.trips
  add column cover_photo_path text;

-- The path must be inside this trip's own folder, with a safe file name.
alter table public.trips
  add constraint trips_cover_photo_path_valid check (
    cover_photo_path is null
    or cover_photo_path ~ ('^' || id::text || '/[0-9a-f-]{36}\.(jpg|png|webp)$')
  );

grant insert (cover_photo_path), update (cover_photo_path) on public.trips to authenticated;

-- The trip id is the first folder of the object's name; anything else gives null
-- (so a malformed name never errors, it is simply denied).
create function private.trip_id_from_path(p_name text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when p_name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/'
      then split_part(p_name, '/', 1)::uuid
  end;
$$;

revoke execute on function private.trip_id_from_path(text) from public, anon;
grant execute on function private.trip_id_from_path(text) to authenticated;

create policy "trip-covers: members read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'trip-covers'
    and (select private.is_trip_member(private.trip_id_from_path(name)))
  );

create policy "trip-covers: owner uploads"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'trip-covers'
    and (select private.is_trip_owner(private.trip_id_from_path(name)))
  );

create policy "trip-covers: owner replaces"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'trip-covers'
    and (select private.is_trip_owner(private.trip_id_from_path(name)))
  )
  with check (
    bucket_id = 'trip-covers'
    and (select private.is_trip_owner(private.trip_id_from_path(name)))
  );

create policy "trip-covers: owner deletes"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'trip-covers'
    and (select private.is_trip_owner(private.trip_id_from_path(name)))
  );
