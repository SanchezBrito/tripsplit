import { describe, expect, it } from '@jest/globals';

import {
  blockFormSchema,
  fieldErrors,
  inviteCodeSchema,
  toTripSummary,
  tripFormSchema,
  tripRowSchema,
  type TripRow,
} from './schemas';

const lisbon = { name: 'Lisboa', countryCode: 'PT', lat: 38.72, lng: -9.14 };
const validTrip = {
  name: '  Lisboa con amigos ',
  destination: lisbon,
  startDate: '2027-03-12',
  endDate: '2027-03-16',
  currency: 'EUR' as const,
  cover: 'dusk' as const,
};

describe('tripFormSchema', () => {
  it('accepts a complete trip and trims the name', () => {
    const result = tripFormSchema.safeParse(validTrip);
    expect(result.success).toBe(true);
    expect(result.data?.name).toBe('Lisboa con amigos');
  });

  it('asks for a destination and dates', () => {
    const result = tripFormSchema.safeParse({
      ...validTrip,
      destination: null,
      startDate: null,
    });
    expect(result.success).toBe(false);
    const errors = fieldErrors(result.error!);
    expect(errors.destination).toBe('trips.errors.destinationRequired');
    expect(errors.dates).toBe('trips.errors.datesRequired');
  });

  it('rejects an end date before the start', () => {
    const result = tripFormSchema.safeParse({ ...validTrip, endDate: '2027-03-01' });
    expect(fieldErrors(result.error!).dates).toBe('trips.errors.datesOrder');
  });

  it('rejects an empty name and unsupported currencies', () => {
    const result = tripFormSchema.safeParse({ ...validTrip, name: '   ', currency: 'XXX' });
    const errors = fieldErrors(result.error!);
    expect(errors.name).toBe('trips.errors.nameRequired');
    expect(errors.currency).toBeDefined();
  });
});

describe('blockFormSchema', () => {
  it('turns the typed amount into minor units of the trip currency', () => {
    expect(
      blockFormSchema('EUR').parse({ name: 'Hotel', category: 'lodging', amount: '650,50' }).amount,
    ).toBe(65050);
    expect(
      blockFormSchema('JPY').parse({ name: 'Tren', category: 'transport', amount: '12000' }).amount,
    ).toBe(12000);
  });

  it('explains what is wrong', () => {
    const result = blockFormSchema('EUR').safeParse({ name: '', category: 'food', amount: 'abc' });
    const errors = fieldErrors(result.error!);
    expect(errors.name).toBe('blocks.errors.nameRequired');
    expect(errors.amount).toBe('blocks.errors.amountInvalid');
  });
});

describe('inviteCodeSchema', () => {
  it('normalises what the user types', () => {
    expect(inviteCodeSchema.parse(' a1b2c 3d4e5 ')).toBe('A1B2C3D4E5');
  });

  it('finds the code inside the pasted invitation message', () => {
    expect(
      inviteCodeSchema.parse('Únete a mi viaje «Lisboa» en TripSplit con este código: a1b2c3d4e5'),
    ).toBe('A1B2C3D4E5');
  });

  it('finds the code inside the WhatsApp-formatted invitation', () => {
    const message =
      '✈️ ¡Vente a *Lisboa*!\n\nÚnete al viaje en TripSplit con este código:\n*a1b2c3d4e5*\n\n' +
      'En la app, toca «Tengo un código» y pega este mensaje.';
    expect(inviteCodeSchema.parse(message)).toBe('A1B2C3D4E5');
  });

  it('rejects codes with the wrong shape', () => {
    expect(inviteCodeSchema.safeParse('SHORT').success).toBe(false);
    expect(inviteCodeSchema.safeParse('ZZZZZZZZZZ').success).toBe(false);
  });
});

describe('toTripSummary', () => {
  const row: TripRow = {
    id: 't1',
    name: 'Lisboa',
    destination_name: 'Lisboa',
    country_code: 'PT',
    lat: 38.72,
    lng: -9.14,
    start_date: '2027-03-12',
    end_date: '2027-03-16',
    currency: 'EUR',
    cover: 'dusk',
    completed_at: null,
    created_at: '2027-01-10T09:00:00Z',
    cover_photo_path: null,
    invite_code: 'A1B2C3D4E5',
    trip_members: [
      {
        user_id: 'u-ben',
        role: 'member',
        profiles: { display_name: 'Ben', paypal_username: 'javascript:alert(1)' },
      },
      {
        user_id: 'g-laura',
        role: 'member',
        profiles: { display_name: 'Laura', guest_trip_id: 't-1' },
      },
      {
        user_id: 'u-ana',
        role: 'owner',
        profiles: { display_name: 'Ana', paypal_username: 'AnaViaja' },
      },
    ],
    budget_blocks: [
      { id: 'b2', name: 'Comida', category: 'food', amount_minor: 30000, position: 1 },
      { id: 'b1', name: 'Hotel', category: 'lodging', amount_minor: 60000, position: 0 },
    ],
    expenses: [
      { trip_amount_minor: 25000, block_id: 'b1', kind: 'expense' },
      { trip_amount_minor: 5000, block_id: null, kind: 'expense' },
      { trip_amount_minor: 9999, block_id: null, kind: 'settlement' },
    ],
  };

  it('adds up the budget and orders blocks and members', () => {
    const trip = toTripSummary(tripRowSchema.parse(row), 'u-ben');
    expect(trip.budgetMinor).toBe(90000);
    expect(trip.blocks.map((block) => block.id)).toEqual(['b1', 'b2']);
    // Owner, then people with an account, then guests.
    expect(trip.members.map((member) => member.name)).toEqual(['Ana', 'Ben', 'Laura']);
    expect(trip.members.map((member) => member.isGuest)).toEqual([false, false, true]);
    expect(trip.myRole).toBe('member');
    expect(trip.spentMinor).toBe(30000);
    // A PayPal name that isn't letters and digits never reaches a link.
    expect(trip.members.map((member) => member.paypal)).toEqual(['AnaViaja', null, null]);
    expect(trip.blocks[0]?.spentMinor).toBe(25000);
    expect(trip.blocks[1]?.spentMinor).toBe(0);
    expect(toTripSummary(row, 'u-ana').myRole).toBe('owner');
  });
});
