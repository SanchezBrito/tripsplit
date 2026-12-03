-- =============================================================================
-- "Mark as paid": a settlement is recorded as a special expense.
-- The debtor "pays" and the whole amount is the creditor's share, so the existing
-- balance maths settles them with no extra logic. Settlements don't count as spending.
-- =============================================================================

alter table public.expenses
  add column kind text not null default 'expense' check (kind in ('expense', 'settlement'));

-- A settlement is never part of a budget block.
alter table public.expenses
  add constraint expenses_settlement_without_block check (kind = 'expense' or block_id is null);

grant insert (kind) on public.expenses to authenticated;

-- -----------------------------------------------------------------------------
-- settle_debt: "from" paid "to" this amount (in the trip currency).
-- SECURITY INVOKER: RLS and the existing triggers apply (caller, payer and receiver must
-- be members; the share adds up to the total).
-- -----------------------------------------------------------------------------

create function public.settle_debt(
  p_trip_id uuid,
  p_from uuid,
  p_to uuid,
  p_amount_minor bigint
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
  v_currency text;
begin
  if p_from = p_to then
    raise exception 'a person cannot pay themselves' using errcode = '23514';
  end if;
  if p_amount_minor is null or p_amount_minor <= 0 then
    raise exception 'invalid amount' using errcode = '23514';
  end if;

  select t.currency into v_currency from public.trips t where t.id = p_trip_id;
  if v_currency is null then
    raise exception 'trip not found' using errcode = 'P0002';
  end if;

  insert into public.expenses (trip_id, block_id, paid_by, description, amount_minor, currency,
                               trip_amount_minor, rate, split_mode, spent_on, kind)
  values (p_trip_id, null, p_from, 'settlement', p_amount_minor, v_currency,
          p_amount_minor, 1, 'amount', current_date, 'settlement')
  returning id into v_id;

  insert into public.expense_shares (expense_id, user_id, share_minor, weight)
  values (v_id, p_to, p_amount_minor, p_amount_minor);

  return v_id;
end;
$$;

revoke execute on function public.settle_debt(uuid, uuid, uuid, bigint) from public, anon;
grant execute on function public.settle_debt(uuid, uuid, uuid, bigint) to authenticated;
