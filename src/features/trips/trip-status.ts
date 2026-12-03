/**
 * Where a trip stands right now, for the trip overview and the home screen.
 * Pure: "today" is passed in, so it is easy to test.
 */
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

/** What the group spent on one day, in the trip currency. Payments between people don't count. */
export function spentOnDay(expenses: readonly Expense[], day: string): number {
  return expenses
    .filter((expense) => expense.kind !== 'settlement' && expense.spentOn === day)
    .reduce((sum, expense) => sum + expense.tripAmountMinor, 0);
}

/** Who pays whom to be even, from the expenses (the same as the "Accounts" tab). */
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

/** My part of it: what I have to pay, and to whom; what others owe me. */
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

/** Today's plans, untimed ones first, then by time. */
export function plansOn(items: readonly PlanItem[], day: string): PlanItem[] {
  return items
    .filter((item) => item.day === day)
    .sort(
      (a, b) =>
        (a.startsAt ?? '').localeCompare(b.startsAt ?? '') || a.title.localeCompare(b.title),
    );
}

/**
 * The trip to feature on the home screen: the one happening today (the latest started
 * if several), otherwise the next one to start. None if every trip is in the past.
 */
export function featuredTrip<T extends { startDate: string; endDate: string }>(
  trips: readonly T[],
  today: string,
): T | null {
  const ongoing = trips
    .filter((trip) => trip.startDate <= today && today <= trip.endDate)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  if (ongoing[0]) return ongoing[0];
  const upcoming = trips
    .filter((trip) => trip.startDate > today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  return upcoming[0] ?? null;
}
