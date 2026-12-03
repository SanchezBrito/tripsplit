import type { Person, TripMember, TripSummary } from './types';

// Sample data for demo mode (the app running without Supabase keys).

export const mockMe: Person = { id: 'u-alex', name: 'Alex' };

const owner = (person: Person): TripMember => ({ ...person, role: 'owner' });
const member = (person: Person): TripMember => ({ ...person, role: 'member' });

const marta: Person = { id: 'u-marta', name: 'Marta Ruiz' };
const pau: Person = { id: 'u-pau', name: 'Pau Vidal' };
const lucia: Person = { id: 'u-lucia', name: 'Lucía Gil' };
const noa: Person = { id: 'u-noa', name: 'Noa' };

export const mockTrips: TripSummary[] = [
  {
    id: 't-lisbon',
    name: 'Lisboa con la cuadrilla',
    destinationName: 'Lisboa',
    countryCode: 'PT',
    lat: 38.7223,
    lng: -9.1393,
    startDate: '2027-03-12',
    endDate: '2027-03-16',
    currency: 'EUR',
    cover: 'dusk',
    budgetMinor: 200000,
    spentMinor: 124000,
    members: [owner(mockMe), member(marta), member(pau), member(lucia)],
    blocks: [
      {
        id: 'b-1',
        name: 'Apartamento',
        category: 'lodging',
        amountMinor: 90000,
        spentMinor: 90000,
        position: 0,
      },
      {
        id: 'b-2',
        name: 'Vuelos',
        category: 'transport',
        amountMinor: 60000,
        spentMinor: 0,
        position: 1,
      },
      {
        id: 'b-3',
        name: 'Comidas',
        category: 'food',
        amountMinor: 50000,
        spentMinor: 24000,
        position: 2,
      },
    ],
    myRole: 'owner',
    inviteCode: 'DEMO000001',
    completedAt: null,
    createdAt: '2026-11-20T10:00:00Z',
    coverPhotoPath: null,
  },
  {
    id: 't-japan',
    name: 'Japón en pareja',
    destinationName: 'Tokio',
    countryCode: 'JP',
    lat: 35.6762,
    lng: 139.6503,
    startDate: '2027-08-03',
    endDate: '2027-08-17',
    currency: 'JPY',
    cover: 'stars',
    budgetMinor: 900000,
    spentMinor: 120000,
    members: [member(mockMe), owner(noa)],
    blocks: [
      {
        id: 'b-4',
        name: 'Ryokan',
        category: 'lodging',
        amountMinor: 400000,
        spentMinor: 120000,
        position: 0,
      },
      {
        id: 'b-5',
        name: 'JR Pass',
        category: 'transport',
        amountMinor: 300000,
        spentMinor: 0,
        position: 1,
      },
      {
        id: 'b-6',
        name: 'Templos',
        category: 'activities',
        amountMinor: 200000,
        spentMinor: 0,
        position: 2,
      },
    ],
    myRole: 'member',
    inviteCode: 'DEMO000002',
    completedAt: null,
    createdAt: '2026-11-10T10:00:00Z',
    coverPhotoPath: null,
  },
];
