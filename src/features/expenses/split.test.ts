import { describe, expect, it } from '@jest/globals';

import {
  splitByAmounts,
  splitByPercentages,
  splitEqually,
  SplitError,
  splitProportionally,
  type Share,
} from './split';

const total = (shares: Share[]) => shares.reduce((sum, share) => sum + share.amount, 0);

describe('splitEqually', () => {
  it('gives the extra cent to the first people', () => {
    expect(splitEqually(1000, ['a', 'b', 'c'])).toEqual([
      { userId: 'a', amount: 334 },
      { userId: 'b', amount: 333 },
      { userId: 'c', amount: 333 },
    ]);
  });

  it('always adds up to the total', () => {
    for (const amount of [1, 7, 99, 100, 12345, 99999]) {
      for (let people = 1; people <= 7; people++) {
        const ids = Array.from({ length: people }, (_, i) => `u${i}`);
        expect(total(splitEqually(amount, ids))).toBe(amount);
      }
    }
  });

  it('rejects invalid input', () => {
    expect(() => splitEqually(1000, [])).toThrow(SplitError);
    expect(() => splitEqually(0, ['a'])).toThrow(SplitError);
    expect(() => splitEqually(10.5, ['a'])).toThrow(SplitError);
    expect(() => splitEqually(1000, ['a', 'a'])).toThrow(SplitError);
  });
});

describe('splitByPercentages', () => {
  it('splits by basis points and keeps every cent', () => {
    const shares = splitByPercentages(1000, [
      { userId: 'a', basisPoints: 3333 },
      { userId: 'b', basisPoints: 3333 },
      { userId: 'c', basisPoints: 3334 },
    ]);
    expect(shares).toEqual([
      { userId: 'a', amount: 333 },
      { userId: 'b', amount: 333 },
      { userId: 'c', amount: 334 },
    ]);
  });

  it('requires exactly 100 %', () => {
    expect(() =>
      splitByPercentages(1000, [
        { userId: 'a', basisPoints: 5000 },
        { userId: 'b', basisPoints: 4000 },
      ]),
    ).toThrow(expect.objectContaining({ key: 'split.errors.percentagesMustSum100' }));
  });
});

describe('splitByAmounts', () => {
  it('accepts amounts that add up', () => {
    expect(
      splitByAmounts(2500, [
        { userId: 'a', amount: 2000 },
        { userId: 'b', amount: 500 },
      ]),
    ).toHaveLength(2);
  });

  it('rejects amounts that do not add up', () => {
    expect(() =>
      splitByAmounts(2500, [
        { userId: 'a', amount: 2000 },
        { userId: 'b', amount: 400 },
      ]),
    ).toThrow(expect.objectContaining({ key: 'split.errors.amountsMustSumTotal' }));
  });
});

describe('splitProportionally', () => {
  it('keeps the proportions and adds up exactly to the new total', () => {
    // 1000 JPY split 700 / 300 becomes 6,20 € split 70 % / 30 %.
    const shares = splitProportionally(620, [
      { userId: 'a', amount: 700 },
      { userId: 'b', amount: 300 },
    ]);
    expect(shares).toEqual([
      { userId: 'a', amount: 434 },
      { userId: 'b', amount: 186 },
    ]);
  });

  it('never loses a cent', () => {
    const shares = splitProportionally(100, [
      { userId: 'a', amount: 1 },
      { userId: 'b', amount: 1 },
      { userId: 'c', amount: 1 },
    ]);
    expect(shares.reduce((sum, share) => sum + share.amount, 0)).toBe(100);
  });

  it('needs at least one positive weight', () => {
    expect(() => splitProportionally(100, [{ userId: 'a', amount: 0 }])).toThrow(SplitError);
  });
});
