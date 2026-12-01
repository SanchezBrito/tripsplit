import { describe, expect, it } from '@jest/globals';

import { buildShares } from './build-shares';
import { SplitError } from './split';

const total = (shares: { shareMinor: number }[]) =>
  shares.reduce((sum, share) => sum + share.shareMinor, 0);

describe('buildShares', () => {
  it('splits equally in the trip currency', () => {
    const shares = buildShares(1000, 1000, { mode: 'equal', participants: ['a', 'b', 'c'] });
    expect(shares.map((share) => share.shareMinor)).toEqual([334, 333, 333]);
    expect(shares.every((share) => share.weight === 1)).toBe(true);
  });

  it('keeps the typed percentages as weights and skips people at 0 %', () => {
    const shares = buildShares(2000, 2000, {
      mode: 'percent',
      parts: [
        { userId: 'a', basisPoints: 7500 },
        { userId: 'b', basisPoints: 2500 },
        { userId: 'c', basisPoints: 0 },
      ],
    });
    expect(shares).toEqual([
      { userId: 'a', shareMinor: 1500, weight: 7500 },
      { userId: 'b', shareMinor: 500, weight: 2500 },
    ]);
  });

  it('carries amounts typed in another currency to the trip currency', () => {
    // A 10.000 JPY dinner (7.000 + 3.000) in a trip in euros: 62,00 €.
    const shares = buildShares(10000, 6200, {
      mode: 'amount',
      parts: [
        { userId: 'a', amount: 7000 },
        { userId: 'b', amount: 3000 },
      ],
    });
    expect(shares).toEqual([
      { userId: 'a', shareMinor: 4340, weight: 7000 },
      { userId: 'b', shareMinor: 1860, weight: 3000 },
    ]);
    expect(total(shares)).toBe(6200);
  });

  it('rejects splits that do not add up', () => {
    expect(() =>
      buildShares(1000, 1000, {
        mode: 'amount',
        parts: [{ userId: 'a', amount: 900 }],
      }),
    ).toThrow(SplitError);
    expect(() =>
      buildShares(1000, 1000, {
        mode: 'percent',
        parts: [{ userId: 'a', basisPoints: 5000 }],
      }),
    ).toThrow(SplitError);
    expect(() => buildShares(1000, 1000, { mode: 'equal', participants: [] })).toThrow(SplitError);
  });
});
