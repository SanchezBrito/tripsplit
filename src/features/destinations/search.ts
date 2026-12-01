import { z } from 'zod';

import type { Destination } from '@/features/trips/types';

/**
 * Destination search with the Open-Meteo geocoding API: free, no API key, and it
 * answers in the user's language ("Londres" in Spanish, "London" in English).
 * Only the typed text and the language are sent; nothing about the user.
 */
const ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';
const MAX_RESULTS = 8;

export type DestinationResult = Destination & {
  id: string;
  /** "Lisboa, Portugal" — region and country, to tell places with the same name apart. */
  detail: string;
};

const responseSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number(),
        name: z.string(),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        country_code: z.string().optional(),
        country: z.string().optional(),
        admin1: z.string().optional(),
      }),
    )
    .optional(),
});

/** Validates the API response and keeps only places with a country. */
export function parseSearchResponse(json: unknown): DestinationResult[] {
  const parsed = responseSchema.safeParse(json);
  if (!parsed.success) return [];
  return (parsed.data.results ?? []).flatMap((place) => {
    const countryCode = place.country_code?.toUpperCase();
    if (!countryCode || !/^[A-Z]{2}$/.test(countryCode)) return [];
    const detail = [place.admin1, place.country]
      .filter((part): part is string => Boolean(part) && part !== place.name)
      .join(', ');
    return [
      {
        id: String(place.id),
        name: place.name.slice(0, 120),
        countryCode,
        lat: place.latitude,
        lng: place.longitude,
        detail,
      },
    ];
  });
}

export async function searchDestinations(
  query: string,
  language: string,
  signal?: AbortSignal,
): Promise<DestinationResult[]> {
  const params = new URLSearchParams({
    name: query.trim().slice(0, 80),
    count: String(MAX_RESULTS),
    language,
    format: 'json',
  });
  const response = await fetch(`${ENDPOINT}?${params.toString()}`, { signal });
  if (!response.ok) throw new Error(`Geocoding failed: ${response.status}`);
  return parseSearchResponse(await response.json());
}
