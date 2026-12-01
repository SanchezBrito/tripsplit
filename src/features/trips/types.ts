export type Person = {
  id: string;
  name: string;
};

/** Shape the UI needs for a trip summary. Will be mapped from Supabase rows in phase 3. */
export type TripSummary = {
  id: string;
  name: string;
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
  budgetMinor: number;
  spentMinor: number;
  members: Person[];
};
