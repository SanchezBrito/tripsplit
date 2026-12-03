import { describe, expect, it } from '@jest/globals';

import { alertLevel, budgetAlerts, newAlerts } from './alerts';

const trip = {
  budgetMinor: 100000,
  spentMinor: 50000,
  blocks: [
    {
      id: 'food',
      name: 'Comida',
      category: 'food' as const,
      amountMinor: 20000,
      spentMinor: 15000,
      position: 0,
    },
    {
      id: 'hotel',
      name: 'Hotel',
      category: 'lodging' as const,
      amountMinor: 60000,
      spentMinor: 35000,
      position: 1,
    },
  ],
};

describe('alertLevel', () => {
  it('warns from 80 % and past the limit', () => {
    expect(alertLevel(79, 100)).toBeNull();
    expect(alertLevel(80, 100)).toBe('near');
    expect(alertLevel(100, 100)).toBe('near');
    expect(alertLevel(101, 100)).toBe('over');
    expect(alertLevel(500, 0)).toBeNull();
  });
});

describe('budgetAlerts', () => {
  it('lists budgets close to or past the limit, past first', () => {
    const alerts = budgetAlerts({
      ...trip,
      spentMinor: 85000,
      blocks: [trip.blocks[0]!, { ...trip.blocks[1]!, spentMinor: 70000 }],
    });
    expect(alerts.map((alert) => [alert.id, alert.level])).toEqual([
      ['hotel', 'over'],
      ['trip', 'near'],
    ]);
  });
});

describe('newAlerts', () => {
  it('warns when a new expense crosses a limit', () => {
    const alerts = newAlerts(trip, null, { blockId: 'food', amountMinor: 2000 });
    expect(alerts.map((alert) => [alert.id, alert.level])).toEqual([['food', 'near']]);
  });

  it('warns again when "close" becomes "past", but not twice for the same level', () => {
    const near = { ...trip, blocks: [{ ...trip.blocks[0]!, spentMinor: 17000 }, trip.blocks[1]!] };
    expect(newAlerts(near, null, { blockId: 'food', amountMinor: 500 })).toEqual([]);
    expect(
      newAlerts(near, null, { blockId: 'food', amountMinor: 5000 }).map((alert) => alert.level),
    ).toEqual(['over']);
  });

  it('counts an edit as the difference, and a moved expense in its new block', () => {
    const before = { blockId: 'hotel', amountMinor: 5000 };
    expect(newAlerts(trip, before, { blockId: 'hotel', amountMinor: 5000 })).toEqual([]);
    expect(
      newAlerts(trip, before, { blockId: 'food', amountMinor: 5000 }).map((alert) => alert.id),
    ).toEqual(['food']);
  });
});
