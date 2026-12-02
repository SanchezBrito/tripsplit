-- =============================================================================
-- RLS tests for replies, edits, reactions and chat themes. Everything is rolled back.
--   npx supabase db query --remote --yes -f supabase/tests/chat_extras_rls.test.sql
-- =============================================================================

begin;

insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@rls.test'),
  ('c0000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cai@rls.test');

create temp table ctx (key text primary key, id uuid, code text) on commit drop;
grant all on ctx to authenticated, anon;

set local role authenticated;

-- Ana's trip (Ben joins) and Cai's own trip.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR')
  returning id, invite_code
)
insert into ctx select 'trip', id, invite_code from t;

with m as (
  insert into public.trip_messages (trip_id, body) values ((select id from ctx where key = 'trip'), 'Hola')
  returning id
)
insert into ctx select 'msg', id, null from m;

select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Roma', 'Roma', 'IT', 41.9, 12.5, '2027-05-01', '2027-05-03', 'EUR')
  returning id
)
insert into ctx select 'other_trip', id, null from t;
with m as (
  insert into public.trip_messages (trip_id, body) values ((select id from ctx where key = 'other_trip'), 'Ciao')
  returning id
)
insert into ctx select 'other_msg', id, null from m;

select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select public.join_trip((select code from ctx where key = 'trip'));

-- -----------------------------------------------------------------------------
-- Ben (member): replies, reacts, changes the theme; can't edit Ana's message.
-- -----------------------------------------------------------------------------
do $$
declare n int;
begin
  insert into public.trip_messages (trip_id, body, reply_to)
  values ((select id from ctx where key = 'trip'), 'Hola Ana', (select id from ctx where key = 'msg'));
  assert (select count(*) from public.trip_messages where reply_to is not null) = 1, 'a member can reply';

  begin
    insert into public.trip_messages (trip_id, body, reply_to)
    values ((select id from ctx where key = 'trip'), 'cruzado', (select id from ctx where key = 'other_msg'));
    raise exception 'FAIL: a reply quoted a message of another trip';
  exception when check_violation then null;
  end;

  insert into public.message_reactions (message_id, emoji) values ((select id from ctx where key = 'msg'), '❤️');
  update public.message_reactions set emoji = '😂' where user_id = auth.uid();
  get diagnostics n = row_count;
  assert n = 1, 'a member can change their reaction';

  begin
    insert into public.message_reactions (message_id, emoji) values ((select id from ctx where key = 'msg'), '🤡');
    raise exception 'FAIL: an emoji outside the list was accepted';
  exception when check_violation or unique_violation then null;
  end;

  begin
    insert into public.message_reactions (message_id, user_id, emoji)
    values ((select id from ctx where key = 'msg'), 'a0000000-0000-4000-8000-00000000000a', '👍');
    raise exception 'FAIL: reacted as someone else';
  exception when insufficient_privilege then null;
  end;

  insert into public.trip_chat_settings (trip_id, theme) values ((select id from ctx where key = 'trip'), 'ocean');
  assert (select updated_by from public.trip_chat_settings) = auth.uid(), 'the database records who changed it';

  update public.trip_messages set body = 'hackeado' where user_id = 'a0000000-0000-4000-8000-00000000000a';
  get diagnostics n = row_count;
  assert n = 0, 'nobody edits the messages of others';

  begin
    update public.trip_messages set trip_id = (select id from ctx where key = 'other_trip') where user_id = auth.uid();
    raise exception 'FAIL: a message was moved to another trip';
  exception when insufficient_privilege then null;
  end;
end $$;

-- -----------------------------------------------------------------------------
-- Ana edits her own message: the database stamps the edit. She sees Ben's reaction
-- and theme, and changes the theme too.
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);

do $$
declare n int;
begin
  update public.trip_messages set body = 'Hola a todos' where id = (select id from ctx where key = 'msg');
  get diagnostics n = row_count;
  assert n = 1, 'you can edit your own message';
  assert (select edited_at from public.trip_messages where id = (select id from ctx where key = 'msg')) is not null,
    'an edit is stamped';

  assert (select count(*) from public.message_reactions) = 1, 'members see reactions';
  assert (select theme from public.trip_chat_settings) = 'ocean', 'members see the chat theme';

  update public.trip_chat_settings set theme = 'sunset';
  get diagnostics n = row_count;
  assert n = 1, 'any member can change the theme';

  begin
    update public.trip_chat_settings set theme = 'disco';
    raise exception 'FAIL: an unknown theme was accepted';
  exception when check_violation then null;
  end;

  delete from public.message_reactions where user_id = 'b0000000-0000-4000-8000-00000000000b';
  get diagnostics n = row_count;
  assert n = 0, 'nobody removes the reactions of others';
end $$;

-- -----------------------------------------------------------------------------
-- Cai (outside the trip) sees and changes nothing.
-- -----------------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);

do $$
declare n int;
begin
  assert (select count(*) from public.message_reactions) = 0, 'a stranger sees no reactions';
  assert (select count(*) from public.trip_chat_settings) = 0, 'a stranger sees no theme';

  update public.trip_chat_settings set theme = 'mono';
  get diagnostics n = row_count;
  assert n = 0, 'a stranger cannot change the theme';

  begin
    insert into public.message_reactions (message_id, emoji) values ((select id from ctx where key = 'msg'), '👍');
    raise exception 'FAIL: a stranger reacted';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
set local role anon;
do $$
begin
  begin
    perform 1 from public.message_reactions;
    raise exception 'FAIL: anon read reactions';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'all chat extras checks passed' as result;

rollback;
