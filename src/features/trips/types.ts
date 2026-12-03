export type Person = {
  id: string;
  name: string;
};

/** Background art of a trip card. Must match the `cover` check in the database. */
export const TRIP_COVERS = ['route', 'dusk', 'aurora', 'ember', 'stars'] as const;
export type TripCover = (typeof TRIP_COVERS)[number];

/** Must match the `category` check of budget_blocks in the database. */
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
  /** Added by name, without an account: can't sign in, but pays and owes like anyone. */
  isGuest?: boolean;
  /** PayPal.me username, to pay this person back in one tap. */
  paypal?: string | null;
};

export type BudgetBlock = {
  id: string;
  name: string;
  category: BudgetCategory;
  /** Minor units of the trip currency. */
  amountMinor: number;
  /** Sum of the expenses assigned to this block, in minor units of the trip currency. */
  spentMinor: number;
  position: number;
};

/** What the UI needs to show a trip. Mapped from Supabase rows in `api.ts`. */
export type TripSummary = {
  id: string;
  name: string;
  /** "Lisboa", as picked in the destination search. */
  destinationName: string;
  /** ISO 3166-1 alpha-2, e.g. "PT". */
  countryCode: string;
  /** Destination coordinates, for the globe. */
  lat: number;
  lng: number;
  /** Calendar days, "YYYY-MM-DD". */
  startDate: string;
  endDate: string;
  /** ISO 4217, e.g. "EUR". */
  currency: string;
  cover: TripCover;
  /** Sum of the budget blocks, in minor units. */
  budgetMinor: number;
  /** Sum of the expenses (phase 4), in minor units. */
  spentMinor: number;
  members: TripMember[];
  blocks: BudgetBlock[];
  /** My role in this trip. */
  myRole: MemberRole;
  inviteCode: string;
  /** When the organiser marked it as completed (ISO), or null while it is active. */
  completedAt: string | null;
  /** When the trip was created (ISO): the home carousel shows the newest first. */
  createdAt: string;
  /** Own cover photo in Storage ("<trip id>/<file>.jpg"), or null for the automatic one. */
  coverPhotoPath: string | null;
};

/** A destination picked in the search. */
export type Destination = {
  name: string;
  countryCode: string;
  lat: number;
  lng: number;
};
