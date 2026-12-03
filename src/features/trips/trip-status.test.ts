import { describe, expect, it } from '@jest/globals';

import type { Expense } from '@/features/expenses/types';

import {
  featuredTrip,
  myPosition,
  plansOn,
  spentOnDay,
  transfersFor,
  tripPhase,
} from './trip-status';

const trip = { startDate: '2027-03-12', endDate: '2027-03-16' };

function expense(partial: Partial<Expense>): Expense {
  return {
    id: 'e',
    tripId: 't',
    blockId: null,
    paidBy: 'ana',
    description: 'Cena',
    amountMinor: 0,
    currency: 'EUR',
    tripAmountMinor: 0,
    rate: 1,
    splitMode: 'equal',
    kind: 'expense',
    spentOn: '2027-03-13',
    shares: [],
    ...partial,
  } as Expense;
}

describe('tripPhase', () => {
  it('counts down, then counts the days, then is over', () => {
    expect(tripPhase(trip, '2027-03-01')).toEqual({ kind: 'upcoming', daysLeft: 11 });
    expect(tripPhase(trip, '2027-03-12')).toEqual({ kind: 'ongoing', day: 1, totalDays: 5 });
    expect(tripPhase(trip, '2027-03-16')).toEqual({ kind: 'ongoing', day: 5, totalDays: 5 });
    expect(tripPhase(trip, '2027-03-17')).toEqual({ kind: 'past' });
  });
});

describe('spentOnDay', () => {
  it('adds the day spending in trip currency, without payments between people', () => {
    const expenses = [
      expense({ tripAmountMinor: 8400 }),
      expense({ tripAmountMinor: 1200 }),
      expense({ tripAmountMinor: 5000, spentOn: '2027-03-14' }),
      expense({ tripAmountMinor: 2300, kind: 'settlement' }),
    ];
    expect(spentOnDay(expenses, '2027-03-13')).toBe(9600);
  });
});

describe('my position', () => {
  it('says what I owe and to whom, and what others owe me', () => {
    // Ana paid 90 for the three of them: Ben and me owe her 30 each.
    const transfers = transfersFor([
      expense({
        paidBy: 'ana',
        tripAmountMinor: 9000,
        shares: [
          { userId: 'ana', shareMinor: 3000 },
          { userId: 'ben', shareMinor: 3000 },
          { userId: 'me', shareMinor: 3000 },
        ] as Expense['shares'],
      }),
    ]);
    expect(myPosition(transfers, 'me')).toEqual({
      iOwe: [{ from: 'me', to: 'ana', amount: 3000 }],
      owedToMe: 0,
    });
    expect(myPosition(transfers, 'ana').owedToMe).toBe(6000);
    expect(myPosition(transfers, undefined)).toEqual({ iOwe: [], owedToMe: 0 });
  });
});

describe('plansOn', () => {
  it('lists the day plans, untimed first, then by time', () => {
    const item = (id: string, startsAt: string | null, day = '2027-03-13') => ({
      id,
      tripId: 't',
      day,
      startsAt,
      title: id,
      note: null,
    });
    expect(
      plansOn(
        [item('b', '18:00'), item('x', null, '2027-03-14'), item('a', '10:00'), item('c', null)],
        '2027-03-13',
      ).map((plan) => plan.id),
    ).toEqual(['c', 'a', 'b']);
  });
});

describe('featuredTrip', () => {
  const a = { id: 'a', startDate: '2027-03-01', endDate: '2027-03-05' };
  const b = { id: 'b', startDate: '2027-03-04', endDate: '2027-03-10' };
  const c = { id: 'c', startDate: '2027-05-01', endDate: '2027-05-03' };
  const d = { id: 'd', startDate: '2027-04-01', endDate: '2027-04-03' };

  it('prefers the trip happening today, the latest started if several', () => {
    expect(featuredTrip([a, b, c], '2027-03-04')?.id).toBe('b');
  });

  it('otherwise the next one to start', () => {
    expect(featuredTrip([a, c, d], '2027-03-20')?.id).toBe('d');
  });

  it('none when everything is over', () => {
    expect(featuredTrip([a, b], '2027-12-01')).toBeNull();
  });
});
