import { describe, expect, it } from '@jest/globals';

import { toReceiptLines, totalsByPerson } from './assign';
import { receiptErrorKey } from './errors';

describe('toReceiptLines', () => {
  it('reads amounts in the receipt currency and drops broken lines', () => {
    const lines = toReceiptLines(
      [
        { name: 'Pizza', quantity: 2, amount: '24.00' },
        { name: 'Agua', quantity: 1, amount: '2.5' },
        { name: 'Basura', quantity: 1, amount: 'abc' },
        { name: 'Gratis', quantity: 1, amount: '0' },
      ],
      'EUR',
    );
    expect(lines).toEqual([
      { id: '0', name: 'Pizza', quantity: 2, amountMinor: 2400 },
      { id: '1', name: 'Agua', quantity: 1, amountMinor: 250 },
    ]);
  });
});

describe('totalsByPerson', () => {
  const lines = [
    { id: '0', name: 'Pizza', quantity: 1, amountMinor: 1000 },
    { id: '1', name: 'Vino', quantity: 1, amountMinor: 900 },
    { id: '2', name: 'Postre', quantity: 1, amountMinor: 500 },
  ];

  it('adds up what each person had, without losing a cent', () => {
    const totals = totalsByPerson(lines, { '0': ['a', 'b', 'c'], '1': ['a', 'b'], '2': ['c'] });
    expect(totals).toEqual([
      { userId: 'a', amount: 334 + 450 },
      { userId: 'b', amount: 333 + 450 },
      { userId: 'c', amount: 333 + 500 },
    ]);
    expect(totals.reduce((sum, share) => sum + share.amount, 0)).toBe(2400);
  });

  it('ignores lines nobody had', () => {
    expect(totalsByPerson(lines, { '0': ['a'] })).toEqual([{ userId: 'a', amount: 1000 }]);
  });
});

describe('receiptErrorKey', () => {
  it('maps the function error codes', () => {
    expect(receiptErrorKey('daily_limit')).toBe('receipts.errors.dailyLimit');
    expect(receiptErrorKey('unreadable')).toBe('receipts.errors.unreadable');
    expect(receiptErrorKey(undefined)).toBe('receipts.errors.generic');
  });
});
