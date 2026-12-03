import { z } from 'zod';

import { TripError, tripErrorKey } from '@/features/trips/api';
import { supabase } from '@/lib/supabase';

import { mockExpenses } from './mock-expenses';
import { SPLIT_MODES, type Expense, type ExpenseShare, type SplitMode } from './types';

const EXPENSE_SELECT = `
  id, trip_id, block_id, paid_by, description, amount_minor, currency,
  trip_amount_minor, rate, split_mode, spent_on, created_at, kind,
  expense_shares ( user_id, share_minor, weight )
`;

/** Data from the network is validated before the UI trusts it. */
const expenseRowSchema = z.object({
  id: z.string(),
  trip_id: z.string(),
  block_id: z.string().nullable(),
  paid_by: z.string(),
  description: z.string(),
  amount_minor: z.number(),
  currency: z.string(),
  trip_amount_minor: z.number(),
  // Postgres `numeric` can arrive as a string: coerce it.
  rate: z.coerce.number(),
  split_mode: z.enum(SPLIT_MODES),
  kind: z.enum(['expense', 'settlement']).catch('expense'),
  spent_on: z.string(),
  expense_shares: z.array(
    z.object({ user_id: z.string(), share_minor: z.number(), weight: z.number() }),
  ),
});

type ExpenseRow = z.infer<typeof expenseRowSchema>;

export function toExpense(row: ExpenseRow): Expense {
  return {
    id: row.id,
    tripId: row.trip_id,
    blockId: row.block_id,
    paidBy: row.paid_by,
    description: row.description,
    amountMinor: row.amount_minor,
    currency: row.currency,
    tripAmountMinor: row.trip_amount_minor,
    rate: row.rate,
    splitMode: row.split_mode,
    kind: row.kind,
    spentOn: row.spent_on,
    shares: row.expense_shares.map((share) => ({
      userId: share.user_id,
      shareMinor: share.share_minor,
      weight: share.weight,
    })),
  };
}

export async function fetchExpenses(tripId: string): Promise<Expense[]> {
  if (!supabase) return mockExpenses.filter((expense) => expense.tripId === tripId);
  const { data, error } = await supabase
    .from('expenses')
    .select(EXPENSE_SELECT)
    .eq('trip_id', tripId)
    .order('spent_on', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw new TripError(tripErrorKey(error));
  return z.array(expenseRowSchema).parse(data).map(toExpense);
}

export type SaveExpenseInput = {
  id?: string;
  tripId: string;
  blockId: string | null;
  paidBy: string;
  description: string;
  amountMinor: number;
  currency: string;
  tripAmountMinor: number;
  rate: number;
  splitMode: SplitMode;
  spentOn: string;
  shares: ExpenseShare[];
};

/** Creates or replaces an expense and its shares in one transaction (RPC save_expense). */
export async function saveExpense(input: SaveExpenseInput): Promise<string> {
  if (!supabase) throw new TripError('trips.errors.demo');
  const { data, error } = await supabase.rpc('save_expense', {
    // The generated types don't know these two can be null.
    p_id: (input.id ?? null) as string,
    p_block_id: input.blockId as string,
    p_trip_id: input.tripId,
    p_paid_by: input.paidBy,
    p_description: input.description,
    p_amount_minor: input.amountMinor,
    p_currency: input.currency,
    p_trip_amount_minor: input.tripAmountMinor,
    p_rate: input.rate,
    p_split_mode: input.splitMode,
    p_spent_on: input.spentOn,
    p_shares: input.shares.map((share) => ({
      user_id: share.userId,
      share_minor: share.shareMinor,
      weight: share.weight,
    })),
  });
  if (error) throw new TripError(tripErrorKey(error));
  return data;
}

/** Records that `from` paid `to` an amount (trip currency): a settlement. */
export async function settleDebt(
  tripId: string,
  from: string,
  to: string,
  amountMinor: number,
): Promise<void> {
  if (!supabase) throw new TripError('trips.errors.demo');
  const { error } = await supabase.rpc('settle_debt', {
    p_trip_id: tripId,
    p_from: from,
    p_to: to,
    p_amount_minor: amountMinor,
  });
  if (error) throw new TripError(tripErrorKey(error));
}

export async function deleteExpense(id: string): Promise<void> {
  if (!supabase) throw new TripError('trips.errors.demo');
  const { error } = await supabase.from('expenses').delete().eq('id', id);
  if (error) throw new TripError(tripErrorKey(error));
}
