-- =============================================================================
-- RLS tests for trip_messages (the trip chat). Everything is rolled back.
--   npx supabase db query --remote --yes -f supabase/tests/messages_rls.test.sql
-- =============================================================================

begin;

insert into auth.users (id, instance_id, aud, role, email) values
  ('a0000000-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ana@rls.test'),
  ('b0000000-0000-4000-8000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'ben@rls.test'),
  ('c0000000-0000-4000-8000-00000000000c', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'cai@rls.test');

create temp table ctx (trip uuid, code text) on commit drop;
grant all on ctx to authenticated, anon;

-- Ana creates a trip and Ben joins.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
with t as (
  insert into public.trips (name, destination_name, country_code, lat, lng, start_date, end_date, currency)
  values ('Lisboa', 'Lisboa', 'PT', 38.72, -9.14, '2027-03-12', '2027-03-16', 'EUR')
  returning id, invite_code
)
insert into ctx select id, invite_code from t;

select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
select public.join_trip((select code from ctx));

-- Ana writes; Ben reads and answers.
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
insert into public.trip_messages (trip_id, body) values ((select trip from ctx), '¿Subimos el bloque de comida?');

do $$
begin
  assert (select user_id from public.trip_messages) = auth.uid(), 'the author is the caller';

  begin
    insert into public.trip_messages (trip_id, user_id, body)
    values ((select trip from ctx), 'b0000000-0000-4000-8000-00000000000b', 'soy Ben (mentira)');
    raise exception 'FAIL: wrote a message as someone else';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.trip_messages (trip_id, body) values ((select trip from ctx), '   ');
    raise exception 'FAIL: an empty message was accepted';
  exception when check_violation then null;
  end;

  begin
    update public.trip_messages set body = 'editado';
    raise exception 'FAIL: a message was edited';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);

do $$
declare n int;
begin
  assert (select count(*) from public.trip_messages) = 1, 'a member reads the chat';
  insert into public.trip_messages (trip_id, body) values ((select trip from ctx), 'Sí, 50 € más');
  assert (select count(*) from public.trip_messages) = 2, 'a member can write';

  delete from public.trip_messages where user_id = 'a0000000-0000-4000-8000-00000000000a';
  get diagnostics n = row_count;
  assert n = 0, 'nobody deletes the messages of others';
end $$;

-- Cai is not in the trip.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);

do $$
begin
  assert (select count(*) from public.trip_messages) = 0, 'a stranger reads nothing';
  begin
    insert into public.trip_messages (trip_id, body) values ((select trip from ctx), 'hola');
    raise exception 'FAIL: a stranger wrote in the chat';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Ben deletes his own message.
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);

do $$
declare n int;
begin
  delete from public.trip_messages where user_id = auth.uid();
  get diagnostics n = row_count;
  assert n = 1, 'you can delete your own messages';
end $$;

reset role;
set local role anon;
do $$
begin
  begin
    perform 1 from public.trip_messages;
    raise exception 'FAIL: anon read the chat';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
select 'all chat checks passed' as result;

rollback;
