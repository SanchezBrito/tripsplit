import type { Expense } from './types';

// Sample expenses for demo mode. They add up to the `spentMinor` of the mock trips.

const equal = (ids: string[], total: number) => {
  const base = Math.floor(total / ids.length);
  return ids.map((userId, index) => ({
    userId,
    shareMinor: base + (index < total - base * ids.length ? 1 : 0),
    weight: 1,
  }));
};

const lisbonGroup = ['u-alex', 'u-marta', 'u-pau', 'u-lucia'];

export const mockExpenses: Expense[] = [
  {
    id: 'e-1',
    tripId: 't-lisbon',
    blockId: 'b-3',
    paidBy: 'u-marta',
    description: 'Cena en Alfama',
    amountMinor: 24000,
    currency: 'EUR',
    tripAmountMinor: 24000,
    rate: 1,
    splitMode: 'equal',
    kind: 'expense',
    spentOn: '2027-03-13',
    shares: equal(lisbonGroup, 24000),
  },
  {
    id: 'e-2',
    tripId: 't-lisbon',
    blockId: null,
    paidBy: 'u-pau',
    description: 'Tranvía 28',
    amountMinor: 10000,
    currency: 'EUR',
    tripAmountMinor: 10000,
    rate: 1,
    splitMode: 'equal',
    kind: 'expense',
    spentOn: '2027-03-12',
    shares: equal(['u-alex', 'u-pau', 'u-lucia'], 10000),
  },
  {
    id: 'e-3',
    tripId: 't-lisbon',
    blockId: 'b-1',
    paidBy: 'u-alex',
    description: 'Apartamento',
    amountMinor: 90000,
    currency: 'EUR',
    tripAmountMinor: 90000,
    rate: 1,
    splitMode: 'equal',
    kind: 'expense',
    spentOn: '2027-03-12',
    shares: equal(lisbonGroup, 90000),
  },
  {
    id: 'e-4',
    tripId: 't-japan',
    blockId: 'b-4',
    paidBy: 'u-noa',
    description: 'Ryokan en Kioto',
    amountMinor: 120000,
    currency: 'JPY',
    tripAmountMinor: 120000,
    rate: 1,
    splitMode: 'equal',
    kind: 'expense',
    spentOn: '2027-08-05',
    shares: equal(['u-alex', 'u-noa'], 120000),
  },
];
