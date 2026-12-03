import type { BudgetBlock, BudgetCategory } from '@/features/trips/types';
import { addDays, daysBetween } from '@/lib/date';

import type { Expense } from './types';

/** Only real spending counts in charts and filters (payments between people don't). */
export function spendingOnly(expenses: Expense[]): Expense[] {
  return expenses.filter((expense) => expense.kind === 'expense');
}

export type CategorySpending = { category: BudgetCategory | 'none'; minor: number };

/** Total per budget category (expenses outside any block go to "none"), biggest first. */
export function spendingByCategory(expenses: Expense[], blocks: BudgetBlock[]): CategorySpending[] {
  const categoryOf = new Map(blocks.map((block) => [block.id, block.category]));
  const totals = new Map<CategorySpending['category'], number>();
  for (const expense of spendingOnly(expenses)) {
    const category = (expense.blockId && categoryOf.get(expense.blockId)) || 'none';
    totals.set(category, (totals.get(category) ?? 0) + expense.tripAmountMinor);
  }
  return [...totals]
    .map(([category, minor]) => ({ category, minor }))
    .filter((entry) => entry.minor > 0)
    .sort((a, b) => b.minor - a.minor);
}

export type DaySpending = { day: string; minor: number };

/** The chart never draws more than this many days (very long trips show the last ones). */
export const MAX_CHART_DAYS = 31;

/**
 * Spending per calendar day, with empty days included so gaps show. Covers the trip
 * dates plus any day with an expense outside them.
 */
export function spendingByDay(
  expenses: Expense[],
  startDay: string,
  endDay: string,
): DaySpending[] {
  const spending = spendingOnly(expenses);
  const totals = new Map<string, number>();
  let first = startDay;
  let last = endDay;
  for (const expense of spending) {
    totals.set(expense.spentOn, (totals.get(expense.spentOn) ?? 0) + expense.tripAmountMinor);
    if (expense.spentOn < first) first = expense.spentOn;
    if (expense.spentOn > last) last = expense.spentOn;
  }
  const count = daysBetween(first, last) + 1;
  const skip = Math.max(count - MAX_CHART_DAYS, 0);
  const days: DaySpending[] = [];
  for (let i = skip; i < count; i++) {
    const day = addDays(first, i);
    days.push({ day, minor: totals.get(day) ?? 0 });
  }
  return days;
}

export type ExpenseFilter = { query: string; paidBy: string | null };

/** Search by description (accents and case ignored) and filter by who paid. */
export function filterExpenses(expenses: Expense[], { query, paidBy }: ExpenseFilter): Expense[] {
  const needle = normalize(query.trim());
  return expenses.filter(
    (expense) =>
      (!paidBy || expense.paidBy === paidBy) &&
      (!needle || normalize(expense.description).includes(needle)),
  );
}

function normalize(text: string): string {
  // NFD splits "é" into "e" + accent mark; the range removes the accent marks.
  return text.normalize('NFD').replace(ACCENT_MARKS, '').toLowerCase();
}

/** Unicode "combining diacritical marks" block (U+0300 to U+036F). */
const ACCENT_MARKS = new RegExp(
  `[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`,
  'g',
);
