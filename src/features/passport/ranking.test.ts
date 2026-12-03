import { describe, expect, it } from '@jest/globals';

import { rankPositions, type RankingEntry } from './ranking';

const entry = (countries: number, trips: number): RankingEntry => ({
  userId: `${countries}-${trips}`,
  name: 'x',
  countries,
  trips,
  isMe: false,
});

describe('rankPositions', () => {
  it('shares a place on a tie', () => {
    expect(rankPositions([entry(5, 7), entry(3, 4), entry(3, 4), entry(1, 1)])).toEqual([
      1, 2, 2, 4,
    ]);
  });
});
