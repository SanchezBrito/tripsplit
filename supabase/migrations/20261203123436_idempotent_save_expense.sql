-- =============================================================================
-- Offline expenses: saving the same expense twice must not create it twice.
--
-- The phone now picks the id of a new expense. An expense added without connection is
-- sent when the connection comes back; if that happens twice (the app was closed just
-- after sending it), the second time finds the id already there and just rewrites the
-- same values instead of adding a duplicate.
-- =============================================================================

-- The app may choose the id of a new expense (a random UUID). Clashing with someone
-- else's expense only makes the insert fail: the primary key stays unique.
grant insert (id) on public.expenses to authenticated;

-- SECURITY INVOKER as before: RLS and the integrity triggers still apply to every write.
create or replace function public.save_expense(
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
  v_id uuid := coalesce(p_id, gen_random_uuid());
begin
  if jsonb_typeof(p_shares) <> 'array' or jsonb_array_length(p_shares) = 0
     or jsonb_array_length(p_shares) > 50 then
    raise exception 'invalid shares' using errcode = '22023';
  end if;

  if exists (select 1 from public.expenses e where e.id = v_id) then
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
  else
    insert into public.expenses (id, trip_id, block_id, paid_by, description, amount_minor,
                                 currency, trip_amount_minor, rate, split_mode, spent_on)
    values (v_id, p_trip_id, p_block_id, p_paid_by, trim(p_description), p_amount_minor,
            p_currency, p_trip_amount_minor, p_rate, p_split_mode, p_spent_on);
  end if;

  insert into public.expense_shares (expense_id, user_id, share_minor, weight)
  select v_id, (s ->> 'user_id')::uuid, (s ->> 'share_minor')::bigint, (s ->> 'weight')::bigint
  from jsonb_array_elements(p_shares) as s;

  return v_id;
end;
$$;
