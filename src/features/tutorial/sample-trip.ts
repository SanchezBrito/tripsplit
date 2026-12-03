/**
 * The sample trip ("Lisbon") a new user can create to try the app without fear.
 * Pure data: who paid what, split between whom. The API calls live in `sample-trip-api.ts`.
 */
import type { TripFormValues } from '@/features/trips/schemas';
import type { BudgetCategory } from '@/features/trips/types';
import { addDays } from '@/lib/date';

/** "me" or the index of one of the sample guests. */
export type SamplePerson = 'me' | 0 | 1 | 2;

export const SAMPLE_GUESTS = ['Ana', 'Ben', 'Carla'] as const;

export type SampleTexts = {
  tripName: string;
  lodging: string;
  food: string;
  transport: string;
  dinner: string;
  taxi: string;
  museum: string;
  flat: string;
  planTram: string;
  planDinner: string;
};

export type SampleTrip = {
  trip: TripFormValues;
  blocks: { name: string; category: BudgetCategory; amountMinor: number }[];
  expenses: {
    description: string;
    amountMinor: number;
    paidBy: SamplePerson;
    between: SamplePerson[];
    category: BudgetCategory;
  }[];
  plans: { day: string; startsAt: string | null; title: string }[];
};

const EVERYONE: SamplePerson[] = ['me', 0, 1, 2];

export function sampleTrip(texts: SampleTexts, today: string): SampleTrip {
  return {
    trip: {
      name: texts.tripName,
      destination: { name: 'Lisboa', countryCode: 'PT', lat: 38.7223, lng: -9.1393 },
      startDate: today,
      endDate: addDays(today, 4),
      currency: 'EUR',
      cover: 'dusk',
    },
    // 600 € in total.
    blocks: [
      { name: texts.lodging, category: 'lodging', amountMinor: 35000 },
      { name: texts.food, category: 'food', amountMinor: 18000 },
      { name: texts.transport, category: 'transport', amountMinor: 7000 },
    ],
    expenses: [
      {
        description: texts.flat,
        amountMinor: 32000,
        paidBy: 'me',
        between: EVERYONE,
        category: 'lodging',
      },
      {
        description: texts.dinner,
        amountMinor: 8400,
        paidBy: 0,
        between: EVERYONE,
        category: 'food',
      },
      {
        description: texts.taxi,
        amountMinor: 2400,
        paidBy: 'me',
        between: EVERYONE,
        category: 'transport',
      },
      {
        description: texts.museum,
        amountMinor: 4000,
        paidBy: 1,
        between: [1, 2],
        category: 'food',
      },
    ],
    plans: [
      { day: today, startsAt: '10:00', title: texts.planTram },
      { day: today, startsAt: '21:00', title: texts.planDinner },
    ],
  };
}
