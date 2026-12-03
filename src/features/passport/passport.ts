import type { TripSummary } from '@/features/trips/types';
import { daysBetween } from '@/lib/date';
import { distanceKm } from '@/lib/geo';

import {
  CONTINENTS,
  COUNTRIES_OF_THE_WORLD,
  continentOf,
  WORLD_COUNTRY_COUNT,
} from './world-countries';

/**
 * The traveller's passport: what they have seen of the world, their level and their
 * achievements. Everything is worked out from the trips marked as completed, in the
 * order they ended (that is when a stamp is earned).
 */

export type Stamp = {
  /** ISO country code. */
  iso: string;
  /** The day of the first trip there ended ("2027-03-16"). */
  day: string;
  /** Trips to that country, oldest first. */
  tripIds: string[];
};

export type PassportStats = {
  stamps: Stamp[];
  /** Countries of the 195 visited (territories don't count). */
  countries: number;
  /** 0..100 */
  percent: number;
  continents: string[];
  /** Different destinations (cities, parks, islands...). */
  places: number;
  trips: number;
  days: number;
  /** Distance between consecutive destinations, in km. */
  km: number;
};

/** Completed trips in the order they ended. */
export function passportTrips(trips: TripSummary[]): TripSummary[] {
  return trips
    .filter((trip) => trip.completedAt)
    .sort((a, b) => a.endDate.localeCompare(b.endDate) || a.id.localeCompare(b.id));
}

export function passportStats(all: TripSummary[]): PassportStats {
  const trips = passportTrips(all);
  const stamps = new Map<string, Stamp>();
  const continents = new Set<string>();
  const places = new Set<string>();
  let days = 0;
  let km = 0;

  trips.forEach((trip, index) => {
    const iso = trip.countryCode.toUpperCase();
    const stamp = stamps.get(iso);
    if (stamp) stamp.tripIds.push(trip.id);
    else stamps.set(iso, { iso, day: trip.endDate, tripIds: [trip.id] });
    const continent = continentOf(iso);
    if (continent && continent !== 'AN') continents.add(continent);
    places.add(`${iso}:${trip.destinationName.trim().toLowerCase()}`);
    days += Math.max(0, daysBetween(trip.startDate, trip.endDate)) + 1;
    const previous = trips[index - 1];
    if (previous) km += distanceKm(previous, trip);
  });

  const countries = [...stamps.keys()].filter((iso) => COUNTRIES_OF_THE_WORLD.has(iso)).length;
  return {
    stamps: [...stamps.values()],
    countries,
    percent: (countries / WORLD_COUNTRY_COUNT) * 100,
    continents: CONTINENTS.filter((continent) => continents.has(continent)),
    places: places.size,
    trips: trips.length,
    days,
    km: Math.round(km),
  };
}

/** "0.5 %" for small numbers (so the first trip shows progress), "12 %" from 10 on. */
export function formatPercent(percent: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: percent > 0 && percent < 10 ? 1 : 0,
  }).format(percent);
}

// ---------------------------------------------------------------------------------
// Levels
// ---------------------------------------------------------------------------------

export const LEVELS = [
  { id: 'newcomer', from: 0 },
  { id: 'tourist', from: 1 },
  { id: 'backpacker', from: 3 },
  { id: 'globetrotter', from: 10 },
  { id: 'explorer', from: 25 },
  { id: 'legend', from: 50 },
] as const;

export type LevelId = (typeof LEVELS)[number]['id'];

export type Level = {
  id: LevelId;
  /** Next level, or null at the top. */
  next: LevelId | null;
  /** Countries still needed for the next level. */
  remaining: number;
  /** 0..1 progress from this level to the next one. */
  progress: number;
};

export function levelFor(countries: number): Level {
  let index = 0;
  LEVELS.forEach((level, i) => {
    if (countries >= level.from) index = i;
  });
  const current = LEVELS[index]!;
  const next = LEVELS[index + 1];
  if (!next) return { id: current.id, next: null, remaining: 0, progress: 1 };
  return {
    id: current.id,
    next: next.id,
    remaining: next.from - countries,
    progress: (countries - current.from) / (next.from - current.from),
  };
}

// ---------------------------------------------------------------------------------
// Achievements
// ---------------------------------------------------------------------------------

/** Goal of an achievement, measured on the trips so far: current value and target. */
type Goal = (trips: TripSummary[], stats: PassportStats) => { current: number; target: number };

const any = (trips: TripSummary[], test: (trip: TripSummary) => boolean) => ({
  current: trips.some(test) ? 1 : 0,
  target: 1,
});

const FAR_AWAY_KM = 10_000;

/** Quarter of the world by longitude: 0..3. */
const quarter = (lng: number) => Math.min(3, Math.max(0, Math.floor((lng + 180) / 90)));

const GOALS = {
  firstTrip: (_trips, stats) => ({ current: Math.min(stats.trips, 1), target: 1 }),
  countries5: (_trips, stats) => ({ current: stats.countries, target: 5 }),
  countries10: (_trips, stats) => ({ current: stats.countries, target: 10 }),
  countries25: (_trips, stats) => ({ current: stats.countries, target: 25 }),
  countries50: (_trips, stats) => ({ current: stats.countries, target: 50 }),
  continents3: (_trips, stats) => ({ current: stats.continents.length, target: 3 }),
  continents6: (_trips, stats) => ({ current: stats.continents.length, target: 6 }),
  trips10: (_trips, stats) => ({ current: stats.trips, target: 10 }),
  southernHemisphere: (trips) => any(trips, (trip) => trip.lat < 0),
  farAway: (trips) => {
    const first = trips[0];
    return any(trips, (trip) => Boolean(first) && distanceKm(first!, trip) >= FAR_AWAY_KM);
  },
  worldTour: (trips) => ({
    current: new Set(trips.map((trip) => quarter(trip.lng))).size,
    target: 4,
  }),
  longTrip: (trips) =>
    any(trips, (trip) => Math.max(0, daysBetween(trip.startDate, trip.endDate)) + 1 >= 14),
  bigGroup: (trips) => any(trips, (trip) => trip.members.length >= 6),
  onBudget: (trips) =>
    any(
      trips,
      (trip) => trip.budgetMinor > 0 && trip.spentMinor > 0 && trip.spentMinor <= trip.budgetMinor,
    ),
} satisfies Record<string, Goal>;

export type AchievementId = keyof typeof GOALS;
export const ACHIEVEMENT_IDS = Object.keys(GOALS) as AchievementId[];

export type Achievement = {
  id: AchievementId;
  unlocked: boolean;
  /** Day the trip that unlocked it ended, or null. */
  day: string | null;
  current: number;
  target: number;
};

/** Every achievement, unlocked or not, with its progress. */
export function achievements(all: TripSummary[]): Achievement[] {
  const trips = passportTrips(all);
  // When was each one unlocked? Replay the trips one by one.
  const unlockedOn = new Map<AchievementId, string>();
  for (let count = 1; count <= trips.length; count++) {
    const sofar = trips.slice(0, count);
    const stats = passportStats(sofar);
    for (const id of ACHIEVEMENT_IDS) {
      if (unlockedOn.has(id)) continue;
      const { current, target } = GOALS[id](sofar, stats);
      if (current >= target) unlockedOn.set(id, sofar[count - 1]!.endDate);
    }
  }
  const stats = passportStats(trips);
  return ACHIEVEMENT_IDS.map((id) => {
    const { current, target } = GOALS[id](trips, stats);
    const day = unlockedOn.get(id) ?? null;
    return { id, unlocked: day !== null, day, current: Math.min(current, target), target };
  });
}

/** Achievements unlocked by going from `before` to `after` (e.g. completing a trip). */
export function newAchievements(before: TripSummary[], after: TripSummary[]): AchievementId[] {
  const had = new Set(
    achievements(before)
      .filter((a) => a.unlocked)
      .map((a) => a.id),
  );
  return achievements(after)
    .filter((a) => a.unlocked && !had.has(a.id))
    .map((a) => a.id);
}

/** Latest unlocked achievements (for the share image), most recent first; achievements without a day (none expected) go last. */
export function latestAchievements(all: Achievement[], max = 3): Achievement[] {
  return all
    .filter((achievement) => achievement.unlocked)
    .sort((a, b) => (b.day ?? '').localeCompare(a.day ?? ''))
    .slice(0, max);
}
