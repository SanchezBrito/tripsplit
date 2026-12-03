import { describe, expect, it } from '@jest/globals';

import type { TripSummary } from '@/features/trips/types';

import { activeTrips, completedTrips, historyStats, newestFirst, tripRecap } from './recap';

const me = { id: 'me', name: 'Alex' };
const ana = { id: 'ana', name: 'Ana' };
const ben = { id: 'ben', name: 'Ben' };

function trip(overrides: Partial<TripSummary>): TripSummary {
  return {
    id: 't',
    name: 'Viaje',
    destinationName: 'Lisboa',
    countryCode: 'PT',
    lat: 0,
    lng: 0,
    startDate: '2027-03-12',
    endDate: '2027-03-16',
    currency: 'EUR',
    cover: 'route',
    budgetMinor: 0,
    spentMinor: 0,
    members: [
      { ...me, role: 'owner' },
      { ...ana, role: 'member' },
    ],
    blocks: [],
    myRole: 'owner',
    inviteCode: 'ABCDEFGHJK',
    completedAt: '2027-03-20T10:00:00Z',
    createdAt: '2027-01-01T10:00:00Z',
    coverPhotoPath: null,
    ...overrides,
  };
}

describe('active and completed trips', () => {
  it('splits the list and orders the history newest first', () => {
    const trips = [
      trip({ id: 'old', startDate: '2026-01-01', endDate: '2026-01-02' }),
      trip({ id: 'open', completedAt: null }),
      trip({ id: 'new', startDate: '2027-05-01', endDate: '2027-05-02' }),
    ];
    expect(activeTrips(trips).map((t) => t.id)).toEqual(['open']);
    expect(completedTrips(trips).map((t) => t.id)).toEqual(['new', 'old']);
  });

  it('puts the most recently created trip first', () => {
    const trips = [
      trip({ id: 'january', createdAt: '2027-01-05T10:00:00Z' }),
      trip({ id: 'march', createdAt: '2027-03-01T10:00:00Z' }),
      trip({ id: 'february', createdAt: '2027-02-10T10:00:00Z' }),
    ];
    expect(newestFirst(trips).map((t) => t.id)).toEqual(['march', 'february', 'january']);
    // The original list keeps its order (the globe joins the trips by date).
    expect(trips[0]?.id).toBe('january');
  });
});

describe('tripRecap', () => {
  it('counts days, companions, per person and the top category', () => {
    const recap = tripRecap(
      trip({
        spentMinor: 40000,
        blocks: [
          {
            id: 'b1',
            name: 'Piso',
            category: 'lodging',
            amountMinor: 0,
            spentMinor: 25000,
            position: 0,
          },
          {
            id: 'b2',
            name: 'Cenas',
            category: 'food',
            amountMinor: 0,
            spentMinor: 10000,
            position: 1,
          },
          {
            id: 'b3',
            name: 'Tapas',
            category: 'food',
            amountMinor: 0,
            spentMinor: 20000,
            position: 2,
          },
        ],
      }),
      'me',
    );
    expect(recap.days).toBe(5);
    expect(recap.companions).toEqual([ana]);
    expect(recap.perPersonMinor).toBe(20000);
    expect(recap.perDayMinor).toBe(8000);
    expect(recap.topCategory).toEqual({ category: 'food', spentMinor: 30000 });
  });

  it('has no top category when nothing was spent in blocks', () => {
    expect(tripRecap(trip({}), 'me').topCategory).toBeNull();
  });
});

describe('historyStats', () => {
  it('adds everything up', () => {
    const stats = historyStats(
      [
        trip({
          id: 'a',
          countryCode: 'PT',
          spentMinor: 1000,
          startDate: '2025-06-01',
          endDate: '2025-06-03',
        }),
        trip({
          id: 'b',
          countryCode: 'JP',
          currency: 'JPY',
          spentMinor: 50000,
          startDate: '2027-08-01',
          endDate: '2027-08-10',
          members: [
            { ...me, role: 'owner' },
            { ...ana, role: 'member' },
            { ...ben, role: 'member' },
          ],
        }),
        trip({
          id: 'c',
          countryCode: 'PT',
          spentMinor: 500,
          startDate: '2026-01-01',
          endDate: '2026-01-01',
        }),
      ],
      'me',
    );
    expect(stats.trips).toBe(3);
    expect(stats.countries).toEqual(['PT', 'JP']);
    expect(stats.days).toBe(3 + 10 + 1);
    expect(stats.spentByCurrency).toEqual([
      { currency: 'JPY', minor: 50000 },
      { currency: 'EUR', minor: 1500 },
    ]);
    expect(stats.topCompanion).toEqual({ person: ana, trips: 3 });
    expect(stats.companions).toBe(2);
    expect(stats.longestTrip?.trip.id).toBe('b');
    expect(stats.firstYear).toBe(2025);
    expect(stats.lastYear).toBe(2027);
  });

  it('is empty without trips', () => {
    const stats = historyStats([], 'me');
    expect(stats.trips).toBe(0);
    expect(stats.topCompanion).toBeNull();
    expect(stats.firstYear).toBeNull();
  });
});
