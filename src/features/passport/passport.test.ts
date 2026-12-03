import { describe, expect, it } from '@jest/globals';

import type { TripSummary } from '@/features/trips/types';

import { achievements, formatPercent, levelFor, newAchievements, passportStats } from './passport';
import { COUNTRIES_OF_THE_WORLD, continentOf, WORLD_COUNTRY_COUNT } from './world-countries';

let next = 0;
function trip(over: Partial<TripSummary>): TripSummary {
  next += 1;
  return {
    id: `t-${next}`,
    name: 'Viaje',
    destinationName: 'Lisboa',
    countryCode: 'PT',
    lat: 38.72,
    lng: -9.14,
    startDate: '2027-03-12',
    endDate: '2027-03-16',
    currency: 'EUR',
    cover: 'dusk',
    budgetMinor: 0,
    spentMinor: 0,
    members: [{ id: 'me', name: 'Yo', role: 'owner' }],
    blocks: [],
    myRole: 'owner',
    inviteCode: 'A1B2C3D4E5',
    completedAt: '2027-03-17T10:00:00Z',
    createdAt: '2027-01-01T00:00:00Z',
    coverPhotoPath: null,
    ...over,
  };
}

const lisbon = trip({});
const porto = trip({
  destinationName: 'Oporto',
  lat: 41.15,
  lng: -8.61,
  startDate: '2027-05-01',
  endDate: '2027-05-03',
});
const tokyo = trip({
  destinationName: 'Tokio',
  countryCode: 'JP',
  lat: 35.68,
  lng: 139.69,
  startDate: '2027-08-01',
  endDate: '2027-08-20',
});
const greenland = trip({
  destinationName: 'Nuuk',
  countryCode: 'GL',
  lat: 64.18,
  lng: -51.72,
  startDate: '2027-09-01',
  endDate: '2027-09-05',
});
const planned = trip({ countryCode: 'AR', completedAt: null });

describe('world countries', () => {
  it('counts the 195 countries, each with a continent', () => {
    expect(WORLD_COUNTRY_COUNT).toBe(195);
    for (const iso of COUNTRIES_OF_THE_WORLD) expect(continentOf(iso)).not.toBeNull();
  });
});

describe('passportStats', () => {
  it('only counts completed trips, one stamp per country', () => {
    const stats = passportStats([tokyo, planned, porto, lisbon, greenland]);
    expect(stats.stamps.map((stamp) => stamp.iso)).toEqual(['PT', 'JP', 'GL']);
    expect(stats.stamps[0]).toEqual({
      iso: 'PT',
      day: '2027-03-16',
      tripIds: [lisbon.id, porto.id],
    });
    expect(stats.trips).toBe(4);
    expect(stats.places).toBe(4);
    expect(stats.days).toBe(5 + 3 + 20 + 5);
    expect(stats.continents).toEqual(['EU', 'AS', 'NA']);
  });

  it('measures the world in countries: territories get a stamp but no percent', () => {
    const stats = passportStats([lisbon, tokyo, greenland]);
    expect(stats.countries).toBe(2);
    expect(stats.percent).toBeCloseTo((2 / 195) * 100);
  });

  it('adds up the distance between destinations in order', () => {
    expect(passportStats([lisbon, porto]).km).toBeGreaterThan(270);
    expect(passportStats([lisbon, porto]).km).toBeLessThan(290);
  });
});

describe('formatPercent', () => {
  it('shows a decimal while the number is small', () => {
    expect(formatPercent((1 / 195) * 100, 'es')).toBe('0,5');
    expect(formatPercent(12.4, 'es')).toBe('12');
    expect(formatPercent(0, 'es')).toBe('0');
  });
});

describe('levelFor', () => {
  it('moves up with the countries and says how many are missing', () => {
    expect(levelFor(0)).toMatchObject({ id: 'newcomer', next: 'tourist', remaining: 1 });
    expect(levelFor(4)).toMatchObject({ id: 'backpacker', next: 'globetrotter', remaining: 6 });
    expect(levelFor(4).progress).toBeCloseTo(1 / 7);
    expect(levelFor(80)).toEqual({ id: 'legend', next: null, remaining: 0, progress: 1 });
  });
});

describe('achievements', () => {
  it('unlocks on the day of the trip that earned it, with progress for the rest', () => {
    const list = achievements([lisbon, tokyo]);
    const get = (id: string) => list.find((achievement) => achievement.id === id)!;
    expect(get('firstTrip')).toMatchObject({ unlocked: true, day: '2027-03-16' });
    expect(get('longTrip')).toMatchObject({ unlocked: true, day: '2027-08-20' });
    expect(get('farAway')).toMatchObject({ unlocked: true });
    expect(get('countries5')).toMatchObject({ unlocked: false, current: 2, target: 5 });
    expect(get('southernHemisphere').unlocked).toBe(false);
  });

  it('says what a trip has just unlocked', () => {
    expect(newAchievements([lisbon], [lisbon, tokyo]).sort()).toEqual(['farAway', 'longTrip']);
    expect(newAchievements([lisbon, porto], [lisbon, porto])).toEqual([]);
    expect(newAchievements([], [planned])).toEqual([]);
  });

  it('rewards a trip that stayed on budget', () => {
    const onBudget = trip({ budgetMinor: 100000, spentMinor: 90000 });
    const over = trip({ budgetMinor: 100000, spentMinor: 120000 });
    const find = (trips: TripSummary[]) =>
      achievements(trips).find((achievement) => achievement.id === 'onBudget')!.unlocked;
    expect(find([over])).toBe(false);
    expect(find([onBudget])).toBe(true);
  });
});
