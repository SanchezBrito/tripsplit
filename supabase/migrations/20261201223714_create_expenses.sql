-- =============================================================================
-- Phase 4: expenses and how each one is split between the people of the trip.
--
-- Money:
--   * amount_minor       what was paid, in the currency of the receipt (currency)
--   * trip_amount_minor  the same amount converted to the trip currency (rate of the day)
--   * share_minor        each person's part, in the trip currency
-- Invariant (checked by the database at commit): the shares of an expense add up
-- exactly to trip_amount_minor, and everyone involved is a member of the trip.
-- =============================================================================

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  block_id uuid references public.budget_blocks (id) on delete set null,
  paid_by uuid not null references public.profiles (id) on delete cascade,
  description text not null check (char_length(trim(description)) between 1 and 80),
  amount_minor bigint not null check (amount_minor between 1 and 100000000000),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  trip_amount_minor bigint not null check (trip_amount_minor between 1 and 100000000000),
  -- 1 unit of `currency` = rate units of the trip currency. 1 when they are the same.
  rate numeric(20, 10) not null default 1 check (rate > 0),
  split_mode text not null check (split_mode in ('equal', 'percent', 'amount')),
  spent_on date not null default current_date,
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.expenses is 'A paid expense of a trip. Its split is in expense_shares.';

create index expenses_trip_id_idx on public.expenses (trip_id, spent_on desc);
create index expenses_block_id_idx on public.expenses (block_id);
create index expenses_paid_by_idx on public.expenses (paid_by);
create index expenses_created_by_idx on public.expenses (created_by);

create table public.expense_shares (
  expense_id uuid not null references public.expenses (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- This person's part, in minor units of the trip currency.
  share_minor bigint not null check (share_minor between 0 and 100000000000),
  -- What was typed to get it, so the form can be edited later:
  -- equal = 1, percent = basis points (33.33 % = 3333), amount = minor units of the expense currency.
  weight bigint not null check (weight between 0 and 100000000000),
  primary key (expense_id, user_id)
);

comment on table public.expense_shares is 'Part of an expense that corresponds to each person.';

create index expense_shares_user_id_idx on public.expense_shares (user_id);

create trigger expenses_set_updated_at
  before update on public.expenses
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Helper for the expense_shares policies (same pattern as is_trip_member).
-- -----------------------------------------------------------------------------

create function private.can_access_expense(p_expense_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.expenses e
    join public.trip_members m on m.trip_id = e.trip_id
    where e.id = p_expense_id and m.user_id = (select auth.uid())
  );
$$;

revoke execute on function private.can_access_expense(uuid) from public, anon;
grant execute on function private.can_access_expense(uuid) to authenticated;

-- -----------------------------------------------------------------------------
-- Integrity checks. They run as triggers so they protect every write path
-- (the RPC below and direct API calls). SECURITY DEFINER so they see all rows
-- they need to compare, whatever the caller's RLS; they only read and raise.
-- -----------------------------------------------------------------------------

-- The payer must be in the trip, and the block (if any) must belong to the same trip.
create function private.check_expense_refs()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.trip_members m where m.trip_id = new.trip_id and m.user_id = new.paid_by
  ) then
    raise exception 'the payer is not a member of the trip' using errcode = '23514';
  end if;
  if new.block_id is not null and not exists (
    select 1 from public.budget_blocks b where b.id = new.block_id and b.trip_id = new.trip_id
  ) then
    raise exception 'the block belongs to another trip' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger expenses_check_refs
  before insert or update of trip_id, paid_by, block_id on public.expenses
  for each row execute function private.check_expense_refs();

-- Everyone with a share must be in the trip.
create function private.check_share_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.expenses e
    join public.trip_members m on m.trip_id = e.trip_id
    where e.id = new.expense_id and m.user_id = new.user_id
  ) then
    raise exception 'a share belongs to someone outside the trip' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger expense_shares_check_member
  before insert or update on public.expense_shares
  for each row execute function private.check_share_member();

-- The shares add up to the total. Checked at COMMIT (deferred), so an expense and
-- its shares can be written in several statements of the same transaction.
create function private.assert_expense_balanced(p_expense_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total bigint;
  v_sum bigint;
  v_count int;
begin
  select e.trip_amount_minor into v_total from public.expenses e where e.id = p_expense_id;
  if not found then
    return; -- the expense was deleted
  end if;
  select coalesce(sum(s.share_minor), 0), count(*) into v_sum, v_count
  from public.expense_shares s where s.expense_id = p_expense_id;
  if v_count = 0 or v_sum <> v_total then
    raise exception 'the shares of an expense must add up to its total' using errcode = '23514';
  end if;
end;
$$;

create function private.expense_balanced_trigger()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'expenses' then
    perform private.assert_expense_balanced(new.id);
  else
    perform private.assert_expense_balanced(coalesce(new.expense_id, old.expense_id));
  end if;
  return null;
end;
$$;

create constraint trigger expenses_balanced
  after insert or update of trip_amount_minor on public.expenses
  deferrable initially deferred
  for each row execute function private.expense_balanced_trigger();

create constraint trigger expense_shares_balanced
  after insert or update or delete on public.expense_shares
  deferrable initially deferred
  for each row execute function private.expense_balanced_trigger();

revoke execute on function private.check_expense_refs() from public, anon, authenticated;
revoke execute on function private.check_share_member() from public, anon, authenticated;
revoke execute on function private.assert_expense_balanced(uuid) from public, anon, authenticated;
revoke execute on function private.expense_balanced_trigger() from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- Privileges + RLS: every member of a trip can read, add, edit and delete its
-- expenses (a group trip is shared bookkeeping).
-- -----------------------------------------------------------------------------

alter table public.expenses enable row level security;
alter table public.expense_shares enable row level security;

revoke all on public.expenses, public.expense_shares from anon, authenticated;

grant select, delete on public.expenses to authenticated;
grant insert (trip_id, block_id, paid_by, description, amount_minor, currency,
              trip_amount_minor, rate, split_mode, spent_on)
  on public.expenses to authenticated;
grant update (block_id, paid_by, description, amount_minor, currency,
              trip_amount_minor, rate, split_mode, spent_on)
  on public.expenses to authenticated;

grant select, delete on public.expense_shares to authenticated;
grant insert (expense_id, user_id, share_minor, weight) on public.expense_shares to authenticated;

create policy "expenses: members read"
  on public.expenses for select
  to authenticated
  using ((select private.is_trip_member(trip_id)));

create policy "expenses: members create as themselves"
  on public.expenses for insert
  to authenticated
  with check ((select private.is_trip_member(trip_id)) and created_by = (select auth.uid()));

create policy "expenses: members update"
  on public.expenses for update
  to authenticated
  using ((select private.is_trip_member(trip_id)))
  with check ((select private.is_trip_member(trip_id)));

create policy "expenses: members delete"
  on public.expenses for delete
  to authenticated
  using ((select private.is_trip_member(trip_id)));

create policy "expense_shares: members read"
  on public.expense_shares for select
  to authenticated
  using ((select private.can_access_expense(expense_id)));

create policy "expense_shares: members create"
  on public.expense_shares for insert
  to authenticated
  with check ((select private.can_access_expense(expense_id)));

create policy "expense_shares: members delete"
  on public.expense_shares for delete
  to authenticated
  using ((select private.can_access_expense(expense_id)));

-- -----------------------------------------------------------------------------
-- save_expense: creates or replaces an expense and its shares in ONE transaction.
-- SECURITY INVOKER: it runs with the caller's rights, so RLS and the triggers
-- above apply exactly as for direct calls.
-- p_shares: [{"user_id": "...", "share_minor": 1234, "weight": 1}, ...]
-- -----------------------------------------------------------------------------

create function public.save_expense(
  p_id uuid,
  p_trip_id uuid,
  p_block_id uuid,
  p_paid_by uuid,
  p_description text,
  p_amount_minor bigint,
  p_currency text,
  p_trip_amount_minor bigint,
  p_rate numeric,
  p_split_mode text,
  p_spent_on date,
  p_shares jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid := p_id;
begin
  if jsonb_typeof(p_shares) <> 'array' or jsonb_array_length(p_shares) = 0
     or jsonb_array_length(p_shares) > 50 then
    raise exception 'invalid shares' using errcode = '22023';
  end if;

  if v_id is null then
    insert into public.expenses (trip_id, block_id, paid_by, description, amount_minor, currency,
                                 trip_amount_minor, rate, split_mode, spent_on)
    values (p_trip_id, p_block_id, p_paid_by, trim(p_description), p_amount_minor, p_currency,
            p_trip_amount_minor, p_rate, p_split_mode, p_spent_on)
    returning id into v_id;
  else
    update public.expenses
    set block_id = p_block_id,
        paid_by = p_paid_by,
        description = trim(p_description),
        amount_minor = p_amount_minor,
        currency = p_currency,
        trip_amount_minor = p_trip_amount_minor,
        rate = p_rate,
        split_mode = p_split_mode,
        spent_on = p_spent_on
    where id = v_id and trip_id = p_trip_id;
    if not found then
      raise exception 'expense not found' using errcode = 'P0002';
    end if;
    delete from public.expense_shares where expense_id = v_id;
  end if;

  insert into public.expense_shares (expense_id, user_id, share_minor, weight)
  select v_id, (s ->> 'user_id')::uuid, (s ->> 'share_minor')::bigint, (s ->> 'weight')::bigint
  from jsonb_array_elements(p_shares) as s;

  return v_id;
end;
$$;

revoke execute on function public.save_expense(uuid, uuid, uuid, uuid, text, bigint, text, bigint, numeric, text, date, jsonb) from public, anon;
grant execute on function public.save_expense(uuid, uuid, uuid, uuid, text, bigint, text, bigint, numeric, text, date, jsonb) to authenticated;

alter publication supabase_realtime add table public.expenses, public.expense_shares;
