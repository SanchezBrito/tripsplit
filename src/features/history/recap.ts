import type { BudgetCategory, Person, TripSummary } from '@/features/trips/types';
import { daysBetween } from '@/lib/date';

/** Trips still being planned or travelled (they stay on the home screen). */
export function activeTrips(trips: TripSummary[]): TripSummary[] {
  return trips.filter((trip) => !trip.completedAt);
}

/** Newest created first: a trip you have just made is the first card on the home. */
export function newestFirst(trips: TripSummary[]): TripSummary[] {
  return [...trips].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/** Completed trips, most recent first: the history. */
export function completedTrips(trips: TripSummary[]): TripSummary[] {
  return trips
    .filter((trip) => trip.completedAt)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
}

export type TripRecap = {
  trip: TripSummary;
  /** Calendar days, both ends included. */
  days: number;
  /** Everybody else in the trip. */
  companions: Person[];
  /** Spending of the whole group (settlements excluded), trip currency. */
  spentMinor: number;
  /** Group spending divided by the people in the trip. */
  perPersonMinor: number;
  perDayMinor: number;
  /** The budget category where most money went, if anything was assigned to blocks. */
  topCategory: { category: BudgetCategory; spentMinor: number } | null;
};

export function tripRecap(trip: TripSummary, myUserId: string): TripRecap {
  const days = daysBetween(trip.startDate, trip.endDate) + 1;
  const people = Math.max(trip.members.length, 1);

  const byCategory = new Map<BudgetCategory, number>();
  for (const block of trip.blocks) {
    byCategory.set(block.category, (byCategory.get(block.category) ?? 0) + block.spentMinor);
  }
  let topCategory: TripRecap['topCategory'] = null;
  for (const [category, spentMinor] of byCategory) {
    if (spentMinor > 0 && (!topCategory || spentMinor > topCategory.spentMinor)) {
      topCategory = { category, spentMinor };
    }
  }

  return {
    trip,
    days,
    companions: trip.members
      .filter((member) => member.id !== myUserId)
      .map(({ id, name }) => ({ id, name })),
    spentMinor: trip.spentMinor,
    perPersonMinor: Math.round(trip.spentMinor / people),
    perDayMinor: Math.round(trip.spentMinor / Math.max(days, 1)),
    topCategory,
  };
}

export type HistoryStats = {
  trips: number;
  /** ISO country codes, in the order they were first visited. */
  countries: string[];
  days: number;
  /** Totals can't be added across currencies: one total per currency, biggest first. */
  spentByCurrency: { currency: string; minor: number }[];
  /** The person I travelled with most. */
  topCompanion: { person: Person; trips: number } | null;
  /** Distinct people I travelled with. */
  companions: number;
  longestTrip: { trip: TripSummary; days: number } | null;
  firstYear: number | null;
  lastYear: number | null;
};

export function historyStats(trips: TripSummary[], myUserId: string): HistoryStats {
  const chronological = [...trips].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const countries: string[] = [];
  const spent = new Map<string, number>();
  const together = new Map<string, { person: Person; trips: number }>();
  let days = 0;
  let longestTrip: HistoryStats['longestTrip'] = null;

  for (const trip of chronological) {
    const recap = tripRecap(trip, myUserId);
    days += recap.days;
    if (!countries.includes(trip.countryCode)) countries.push(trip.countryCode);
    spent.set(trip.currency, (spent.get(trip.currency) ?? 0) + trip.spentMinor);
    for (const person of recap.companions) {
      const entry = together.get(person.id) ?? { person, trips: 0 };
      entry.trips += 1;
      together.set(person.id, entry);
    }
    if (!longestTrip || recap.days > longestTrip.days) longestTrip = { trip, days: recap.days };
  }

  let topCompanion: HistoryStats['topCompanion'] = null;
  for (const entry of together.values()) {
    if (!topCompanion || entry.trips > topCompanion.trips) topCompanion = entry;
  }

  const year = (trip: TripSummary | undefined) =>
    trip ? Number(trip.startDate.slice(0, 4)) : null;

  return {
    trips: trips.length,
    countries,
    days,
    spentByCurrency: [...spent]
      .map(([currency, minor]) => ({ currency, minor }))
      .sort((a, b) => b.minor - a.minor),
    topCompanion,
    companions: together.size,
    longestTrip,
    firstYear: year(chronological[0]),
    lastYear: year(chronological.at(-1)),
  };
}
