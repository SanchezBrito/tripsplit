import type { Person, TripSummary } from './types';

// Development-only sample data for the design showcase.
// Removed when real data arrives from Supabase (phases 2-3).

export const mockMe: Person = { id: 'u-alex', name: 'Alex' };

const marta: Person = { id: 'u-marta', name: 'Marta Ruiz' };
const pau: Person = { id: 'u-pau', name: 'Pau Vidal' };
const lucia: Person = { id: 'u-lucia', name: 'Lucía Gil' };
const noa: Person = { id: 'u-noa', name: 'Noa' };

export const mockTrips: TripSummary[] = [
  {
    id: 't-lisbon',
    name: 'Lisboa con la cuadrilla',
    countryCode: 'PT',
    lat: 38.7223,
    lng: -9.1393,
    startDate: '2027-03-12',
    endDate: '2027-03-16',
    currency: 'EUR',
    budgetMinor: 200000,
    spentMinor: 124000,
    members: [mockMe, marta, pau, lucia],
  },
  {
    id: 't-japan',
    name: 'Japón en pareja',
    countryCode: 'JP',
    lat: 35.6762,
    lng: 139.6503,
    startDate: '2027-08-03',
    endDate: '2027-08-17',
    currency: 'JPY',
    budgetMinor: 900000,
    spentMinor: 120000,
    members: [mockMe, noa],
  },
];
