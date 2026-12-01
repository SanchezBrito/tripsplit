import { describe, expect, it } from '@jest/globals';

import { computeBalances, settleUp, type Balance, type Transfer } from './settle-up';
import { splitEqually } from './split';

/** Applies the transfers and checks everybody ends at 0. */
function settlesEveryone(balances: Balance[], transfers: Transfer[]): boolean {
  const net = new Map(balances.map((b) => [b.userId, b.net]));
  for (const t of transfers) {
    net.set(t.from, (net.get(t.from) ?? 0) + t.amount);
    net.set(t.to, (net.get(t.to) ?? 0) - t.amount);
  }
  return [...net.values()].every((value) => value === 0);
}

const net = (balances: Balance[], userId: string) =>
  balances.find((b) => b.userId === userId)?.net ?? 0;

describe('computeBalances', () => {
  it('a shared dinner: the payer is owed what the others ate', () => {
    // Ana pays 90 € for 3 people.
    const balances = computeBalances([
      { paidBy: 'ana', amount: 9000, shares: splitEqually(9000, ['ana', 'bea', 'carl']) },
    ]);
    expect(net(balances, 'ana')).toBe(6000);
    expect(net(balances, 'bea')).toBe(-3000);
    expect(net(balances, 'carl')).toBe(-3000);
  });

  it('an individual expense does not change anybody', () => {
    const balances = computeBalances([
      { paidBy: 'ana', amount: 1500, shares: [{ userId: 'ana', amount: 1500 }] },
    ]);
    expect(net(balances, 'ana')).toBe(0);
  });

  it('balances always add up to zero', () => {
    const balances = computeBalances([
      { paidBy: 'a', amount: 1001, shares: splitEqually(1001, ['a', 'b', 'c']) },
      { paidBy: 'b', amount: 333, shares: splitEqually(333, ['a', 'b']) },
      { paidBy: 'c', amount: 77, shares: splitEqually(77, ['b', 'c']) },
    ]);
    expect(balances.reduce((sum, b) => sum + b.net, 0)).toBe(0);
  });
});

describe('settleUp', () => {
  it('needs no transfers when everyone is even', () => {
    expect(settleUp([{ userId: 'a', net: 0 }])).toEqual([]);
  });

  it('settles the shared dinner with 2 transfers', () => {
    const balances: Balance[] = [
      { userId: 'ana', net: 6000 },
      { userId: 'bea', net: -3000 },
      { userId: 'carl', net: -3000 },
    ];
    const transfers = settleUp(balances);
    expect(transfers).toHaveLength(2);
    expect(settlesEveryone(balances, transfers)).toBe(true);
  });

  it('finds the true minimum where the simple greedy method does not', () => {
    // Two independent groups: {a +5, c -3, d -2} and {b +4, e -4}.
    // Greedy ("biggest debtor pays biggest creditor") needs 4 transfers; the minimum is 3.
    const balances: Balance[] = [
      { userId: 'a', net: 500 },
      { userId: 'b', net: 400 },
      { userId: 'c', net: -300 },
      { userId: 'd', net: -200 },
      { userId: 'e', net: -400 },
    ];
    const transfers = settleUp(balances);
    expect(transfers).toHaveLength(3);
    expect(settlesEveryone(balances, transfers)).toBe(true);
  });

  it('always settles everyone with at most n - 1 transfers (random cases)', () => {
    let seed = 42;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    for (let round = 0; round < 200; round++) {
      const people = 2 + Math.floor(random() * 7);
      const balances: Balance[] = Array.from({ length: people - 1 }, (_, i) => ({
        userId: `u${i}`,
        net: Math.floor(random() * 2001) - 1000,
      }));
      const rest = -balances.reduce((sum, b) => sum + b.net, 0);
      balances.push({ userId: `u${people - 1}`, net: rest });

      const transfers = settleUp(balances);
      expect(settlesEveryone(balances, transfers)).toBe(true);
      expect(transfers.length).toBeLessThanOrEqual(balances.filter((b) => b.net !== 0).length - 1);
      expect(transfers.every((t) => t.amount > 0)).toBe(true);
    }
  });

  it('rejects balances that do not add up', () => {
    expect(() => settleUp([{ userId: 'a', net: 5 }])).toThrow();
  });
});
