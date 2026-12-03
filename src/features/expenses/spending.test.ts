import { describe, expect, it } from '@jest/globals';

import type { BudgetBlock } from '@/features/trips/types';

import { filterExpenses, spendingByCategory, spendingByDay } from './spending';
import type { Expense } from './types';

function expense(overrides: Partial<Expense>): Expense {
  return {
    id: 'e',
    tripId: 't',
    blockId: null,
    paidBy: 'ana',
    description: 'Cena',
    amountMinor: 1000,
    currency: 'EUR',
    tripAmountMinor: 1000,
    rate: 1,
    splitMode: 'equal',
    kind: 'expense',
    spentOn: '2027-03-12',
    shares: [],
    ...overrides,
  };
}

const blocks: BudgetBlock[] = [
  { id: 'b1', name: 'Piso', category: 'lodging', amountMinor: 0, spentMinor: 0, position: 0 },
  { id: 'b2', name: 'Comidas', category: 'food', amountMinor: 0, spentMinor: 0, position: 1 },
];

describe('spendingByCategory', () => {
  it('adds up per category, ignores payments and sorts biggest first', () => {
    expect(
      spendingByCategory(
        [
          expense({ blockId: 'b2', tripAmountMinor: 500 }),
          expense({ blockId: 'b1', tripAmountMinor: 3000 }),
          expense({ blockId: 'b2', tripAmountMinor: 700 }),
          expense({ blockId: null, tripAmountMinor: 200 }),
          expense({ kind: 'settlement', tripAmountMinor: 9999 }),
        ],
        blocks,
      ),
    ).toEqual([
      { category: 'lodging', minor: 3000 },
      { category: 'food', minor: 1200 },
      { category: 'none', minor: 200 },
    ]);
  });
});

describe('spendingByDay', () => {
  it('includes empty days and days outside the trip', () => {
    expect(
      spendingByDay(
        [
          expense({ spentOn: '2027-03-12', tripAmountMinor: 100 }),
          expense({ spentOn: '2027-03-12', tripAmountMinor: 50 }),
          expense({ spentOn: '2027-03-15', tripAmountMinor: 300 }),
        ],
        '2027-03-13',
        '2027-03-14',
      ),
    ).toEqual([
      { day: '2027-03-12', minor: 150 },
      { day: '2027-03-13', minor: 0 },
      { day: '2027-03-14', minor: 0 },
      { day: '2027-03-15', minor: 300 },
    ]);
  });

  it('keeps at most a month of days', () => {
    expect(spendingByDay([], '2027-01-01', '2027-12-31')).toHaveLength(31);
  });
});

describe('filterExpenses', () => {
  const list = [
    expense({ id: '1', description: 'Café en Belém', paidBy: 'ana' }),
    expense({ id: '2', description: 'Tranvía', paidBy: 'ben' }),
  ];
  it('searches ignoring accents and case', () => {
    expect(filterExpenses(list, { query: 'belem', paidBy: null }).map((e) => e.id)).toEqual(['1']);
  });
  it('filters by who paid', () => {
    expect(filterExpenses(list, { query: '', paidBy: 'ben' }).map((e) => e.id)).toEqual(['2']);
  });
});
