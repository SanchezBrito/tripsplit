import type { BudgetBlock, BudgetCategory } from '@/features/trips/types';
import { addDays, daysBetween } from '@/lib/date';

import type { Expense } from './types';

export function spendingOnly(expenses: Expense[]): Expense[] {
  return expenses.filter((expense) => expense.kind === 'expense');
}

export type CategorySpending = { category: BudgetCategory | 'none'; minor: number };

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

export const MAX_CHART_DAYS = 31;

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

export function filterExpenses(expenses: Expense[], { query, paidBy }: ExpenseFilter): Expense[] {
  const needle = normalize(query.trim());
  return expenses.filter(
    (expense) =>
      (!paidBy || expense.paidBy === paidBy) &&
      (!needle || normalize(expense.description).includes(needle)),
  );
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(ACCENT_MARKS, '').toLowerCase();
}

const ACCENT_MARKS = new RegExp(
  `[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`,
  'g',
);
