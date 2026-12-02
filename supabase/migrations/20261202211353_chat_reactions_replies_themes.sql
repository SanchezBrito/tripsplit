-- =============================================================================
-- A complete trip chat: replies, editing, reactions and a shared chat theme.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Replies and edits on trip_messages
-- -----------------------------------------------------------------------------

alter table public.trip_messages
  add column reply_to uuid references public.trip_messages (id) on delete set null,
  add column edited_at timestamptz;

create index trip_messages_reply_to_idx on public.trip_messages (reply_to);

-- A reply quotes a message of the same trip.
create function private.check_message_reply()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.reply_to is not null and not exists (
    select 1 from public.trip_messages m where m.id = new.reply_to and m.trip_id = new.trip_id
  ) then
    raise exception 'a reply must quote a message of the same trip' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function private.check_message_reply() from public, anon, authenticated;

create trigger trip_messages_check_reply
  before insert on public.trip_messages
  for each row execute function private.check_message_reply();

-- Editing: only the text changes, and the database stamps when.
create function private.stamp_message_edit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.body is distinct from old.body then
    new.edited_at = now();
  end if;
  return new;
end;
$$;

revoke execute on function private.stamp_message_edit() from public, anon, authenticated;

create trigger trip_messages_stamp_edit
  before update on public.trip_messages
  for each row execute function private.stamp_message_edit();

grant insert (reply_to) on public.trip_messages to authenticated;
grant update (body) on public.trip_messages to authenticated;

-- Edit: only your own messages.
create policy "trip_messages: edit own"
  on public.trip_messages for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- Reactions: one emoji per person and message, from a fixed set.
-- -----------------------------------------------------------------------------

create table public.message_reactions (
  message_id uuid not null references public.trip_messages (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  emoji text not null check (emoji in ('❤️', '😂', '😮', '😢', '😡', '👍', '🔥', '🙏')),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

comment on table public.message_reactions is 'Emoji reactions to chat messages (one per person and message).';

create index message_reactions_user_id_idx on public.message_reactions (user_id);

create function private.can_access_message(p_message_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.trip_messages msg
    join public.trip_members m on m.trip_id = msg.trip_id
    where msg.id = p_message_id and m.user_id = (select auth.uid())
  );
$$;

revoke execute on function private.can_access_message(uuid) from public, anon;
grant execute on function private.can_access_message(uuid) to authenticated;

alter table public.message_reactions enable row level security;
revoke all on public.message_reactions from anon, authenticated;
grant select, delete on public.message_reactions to authenticated;
grant insert (message_id, emoji) on public.message_reactions to authenticated;
grant update (emoji) on public.message_reactions to authenticated;

create policy "message_reactions: members read"
  on public.message_reactions for select
  to authenticated
  using ((select private.can_access_message(message_id)));

create policy "message_reactions: react as yourself"
  on public.message_reactions for insert
  to authenticated
  with check (user_id = (select auth.uid()) and (select private.can_access_message(message_id)));

create policy "message_reactions: change own"
  on public.message_reactions for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "message_reactions: remove own"
  on public.message_reactions for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- Chat theme: one per trip, any member can change it and everyone sees it.
-- -----------------------------------------------------------------------------

create table public.trip_chat_settings (
  trip_id uuid primary key references public.trips (id) on delete cascade,
  theme text not null default 'classic'
    check (theme in ('classic', 'sunset', 'ocean', 'forest', 'berry', 'sand', 'neon', 'mono')),
  updated_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now()
);

comment on table public.trip_chat_settings is 'Look of each trip chat, shared by its members.';

create index trip_chat_settings_updated_by_idx on public.trip_chat_settings (updated_by);

-- Who changed it and when are set by the database, never by the client.
create function private.stamp_chat_settings()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_by = (select auth.uid());
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function private.stamp_chat_settings() from public, anon, authenticated;

create trigger trip_chat_settings_stamp
  before insert or update on public.trip_chat_settings
  for each row execute function private.stamp_chat_settings();

alter table public.trip_chat_settings enable row level security;
revoke all on public.trip_chat_settings from anon, authenticated;
grant select on public.trip_chat_settings to authenticated;
grant insert (trip_id, theme) on public.trip_chat_settings to authenticated;
grant update (theme) on public.trip_chat_settings to authenticated;

create policy "trip_chat_settings: members read"
  on public.trip_chat_settings for select
  to authenticated
  using ((select private.is_trip_member(trip_id)));

create policy "trip_chat_settings: members create"
  on public.trip_chat_settings for insert
  to authenticated
  with check ((select private.is_trip_member(trip_id)));

create policy "trip_chat_settings: members change"
  on public.trip_chat_settings for update
  to authenticated
  using ((select private.is_trip_member(trip_id)))
  with check ((select private.is_trip_member(trip_id)));

alter publication supabase_realtime add table public.message_reactions, public.trip_chat_settings;
