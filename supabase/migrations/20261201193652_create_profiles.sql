-- =============================================================================
-- profiles: public data of each user (name, avatar, preferences).
-- One row per auth user, created automatically by a trigger on sign-up.
-- =============================================================================

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 50),
  avatar_url text check (avatar_url is null or char_length(avatar_url) <= 500),
  preferred_language text not null default 'es'
    check (preferred_language in ('es', 'en', 'ca', 'fr')),
  preferred_currency text not null default 'EUR'
    check (preferred_currency ~ '^[A-Z]{3}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public profile of each user. Created by the on_auth_user_created trigger.';

-- -----------------------------------------------------------------------------
-- Security: RLS + the minimum privileges the app needs.
-- New tables are not exposed to the Data API automatically, so grants are explicit.
-- -----------------------------------------------------------------------------

alter table public.profiles enable row level security;

-- Anonymous visitors get nothing. Signed-in users can read and update, never insert
-- (the trigger does it) or delete (deleting the auth user cascades).
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- Column-level grant: id, created_at and updated_at can never be changed by the app.
grant update (display_name, avatar_url, preferred_language, preferred_currency)
  on public.profiles to authenticated;

-- Policy: each user can read only their own profile.
-- (Phase 3 adds a policy to read the profiles of people you share a trip with.)
create policy "profiles: read own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

-- Policy: each user can update only their own profile.
-- USING picks which rows can be updated; WITH CHECK stops moving a row to another user.
create policy "profiles: update own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- -----------------------------------------------------------------------------
-- updated_at maintained by the database, not by the client.
-- -----------------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Create the profile when a user signs up.
--
-- SECURITY DEFINER is required here: the trigger runs as the auth service, which
-- has no rights on public.profiles. It is safe because:
--   * it only inserts the row of the user being created (new.id),
--   * search_path is empty, so no object can be hijacked,
--   * nobody can call it directly (EXECUTE revoked below).
-- raw_user_meta_data is user-controlled: it is only used as the initial display
-- name (trimmed and cut to 50 chars), never for authorization.
-- -----------------------------------------------------------------------------

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
        split_part(new.email, '@', 1),
        'Traveller'
      ),
      50
    )
  );
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
