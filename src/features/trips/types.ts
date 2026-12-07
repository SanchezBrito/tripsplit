export type Person = {
  id: string;
  name: string;
};

export const TRIP_COVERS = ['route', 'dusk', 'aurora', 'ember', 'stars'] as const;
export type TripCover = (typeof TRIP_COVERS)[number];

export const BUDGET_CATEGORIES = [
  'lodging',
  'transport',
  'food',
  'activities',
  'shopping',
  'other',
] as const;
export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];

export type MemberRole = 'owner' | 'member';

export type TripMember = Person & {
  role: MemberRole;
  isGuest?: boolean;
  paypal?: string | null;
};

export type BudgetBlock = {
  id: string;
  name: string;
  category: BudgetCategory;
  amountMinor: number;
  spentMinor: number;
  position: number;
};

export type TripSummary = {
  id: string;
  name: string;
  destinationName: string;
  countryCode: string;
  lat: number;
  lng: number;
  startDate: string;
  endDate: string;
  currency: string;
  cover: TripCover;
  budgetMinor: number;
  spentMinor: number;
  members: TripMember[];
  blocks: BudgetBlock[];
  myRole: MemberRole;
  inviteCode: string;
  completedAt: string | null;
  createdAt: string;
  coverPhotoPath: string | null;
};

export type Destination = {
  name: string;
  countryCode: string;
  lat: number;
  lng: number;
};
