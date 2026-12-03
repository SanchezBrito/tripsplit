import { describe, expect, it } from '@jest/globals';

import { latestAchievements, type Achievement } from './passport';

const badge = (id: Achievement['id'], day: string | null, unlocked = true): Achievement => ({
  id,
  unlocked,
  day,
  current: 1,
  target: 1,
});

describe('latestAchievements', () => {
  it('shows the newest unlocked ones first, at most three', () => {
    const all = [
      badge('firstTrip', '2025-01-10'),
      badge('countries5', '2026-04-02'),
      badge('trips10', null, false),
      badge('longTrip', '2026-08-20'),
      badge('bigGroup', '2025-06-01'),
    ];
    expect(latestAchievements(all).map((a) => a.id)).toEqual([
      'longTrip',
      'countries5',
      'bigGroup',
    ]);
  });
});
