import { computeBalances, settleUp, type Transfer } from '@/features/expenses/settle-up';
import type { Expense } from '@/features/expenses/types';
import type { PlanItem } from '@/features/itinerary/plan';
import { daysBetween } from '@/lib/date';

export type TripPhase =
  | { kind: 'upcoming'; daysLeft: number }
  | { kind: 'ongoing'; day: number; totalDays: number }
  | { kind: 'past' };

export function tripPhase(trip: { startDate: string; endDate: string }, today: string): TripPhase {
  if (today < trip.startDate)
    return { kind: 'upcoming', daysLeft: daysBetween(today, trip.startDate) };
  if (today > trip.endDate) return { kind: 'past' };
  return {
    kind: 'ongoing',
    day: daysBetween(trip.startDate, today) + 1,
    totalDays: daysBetween(trip.startDate, trip.endDate) + 1,
  };
}

export function spentOnDay(expenses: readonly Expense[], day: string): number {
  return expenses
    .filter((expense) => expense.kind !== 'settlement' && expense.spentOn === day)
    .reduce((sum, expense) => sum + expense.tripAmountMinor, 0);
}

export function transfersFor(expenses: readonly Expense[]): Transfer[] {
  return settleUp(
    computeBalances(
      expenses.map((expense) => ({
        paidBy: expense.paidBy,
        amount: expense.tripAmountMinor,
        shares: expense.shares.map((share) => ({ userId: share.userId, amount: share.shareMinor })),
      })),
    ),
  );
}

export function myPosition(
  transfers: readonly Transfer[],
  me: string | undefined,
): { iOwe: Transfer[]; owedToMe: number } {
  if (!me) return { iOwe: [], owedToMe: 0 };
  return {
    iOwe: transfers.filter((transfer) => transfer.from === me),
    owedToMe: transfers
      .filter((transfer) => transfer.to === me)
      .reduce((sum, transfer) => sum + transfer.amount, 0),
  };
}

export function plansOn(items: readonly PlanItem[], day: string): PlanItem[] {
  return items
    .filter((item) => item.day === day)
    .sort(
      (a, b) =>
        (a.startsAt ?? '').localeCompare(b.startsAt ?? '') || a.title.localeCompare(b.title),
    );
}
