import { z } from 'zod';

import type { Destination } from '@/features/trips/types';

import { searchLandmarks } from './landmarks';
import { distanceKm, normalizeName } from './photo';

/**
 * Destination search, two sources at once:
 *  - Towns and regions: the Open-Meteo geocoding API (free, no API key, answers in the
 *    user's language: "Londres" in Spanish, "London" in English).
 *  - Famous places that are not towns (theme parks, national parks, monuments...):
 *    Wikipedia, see landmarks.ts.
 * Only the typed text and the language are sent; nothing about the user.
 */
const ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';
const MAX_RESULTS = 8;

export type DestinationResult = Destination & {
  id: string;
  /** "Lisboa, Portugal" — region and country, to tell places with the same name apart. */
  detail: string;
  /** A town or region, or a famous place (park, monument...): changes the row's icon. */
  kind: 'place' | 'landmark';
};

/** Most results shown in the list. */
const MAX_SHOWN = 8;

/** GeoNames feature codes of towns, regions and countries (no code: treat as a town). */
export function isTownOrRegion(featureCode: string | undefined): boolean {
  return !featureCode || /^(PPL|ADM|PCL)/.test(featureCode);
}

/** A Wikipedia landmark replaces an Open-Meteo park or site this close to it. */
const SAME_PLACE_KM = 5;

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
        /** GeoNames code: PPL… town, ADM… region, PCL… country; others are parks, peaks… */
        feature_code: z.string().optional(),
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
        kind: isTownOrRegion(place.feature_code) ? ('place' as const) : ('landmark' as const),
      },
    ];
  });
}

/**
 * One list from both sources, best guesses first:
 *  1. famous places named exactly what was typed ("Alhambra"),
 *  2. the main town (Open-Meteo sorts towns by size),
 *  3. famous places whose name contains what was typed ("Parque nacional de Yellowstone"),
 *  4. the other towns, then the other famous places.
 * Open-Meteo's own parks and sites ("Disneyland Paris Parc") go last, or are dropped when
 * Wikipedia found the same place with a better name.
 */
export function mergeResults(
  query: string,
  places: DestinationResult[],
  landmarks: DestinationResult[],
): DestinationResult[] {
  const wanted = normalizeName(query);
  const towns = places.filter((place) => place.kind === 'place');
  const sites = places.filter(
    (place) =>
      place.kind === 'landmark' &&
      !landmarks.some((landmark) => distanceKm(place, landmark) < SAME_PLACE_KM),
  );
  const exact = landmarks.filter((landmark) => normalizeName(landmark.name) === wanted);
  const containing = landmarks.filter(
    (landmark) => !exact.includes(landmark) && normalizeName(landmark.name).includes(wanted),
  );
  const otherLandmarks = landmarks.filter(
    (landmark) => !exact.includes(landmark) && !containing.includes(landmark),
  );
  return [
    ...exact,
    ...towns.slice(0, 1),
    ...containing,
    ...towns.slice(1),
    ...otherLandmarks,
    ...sites,
  ].slice(0, MAX_SHOWN);
}

async function searchPlaces(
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

export async function searchDestinations(
  query: string,
  language: string,
  signal?: AbortSignal,
): Promise<DestinationResult[]> {
  // One source failing (or being slow to answer) doesn't hide the other's results.
  const [places, landmarks] = await Promise.allSettled([
    searchPlaces(query, language, signal),
    searchLandmarks(query, language, signal),
  ]);
  if (places.status === 'rejected' && landmarks.status === 'rejected') throw places.reason;
  return mergeResults(
    query,
    places.status === 'fulfilled' ? places.value : [],
    landmarks.status === 'fulfilled' ? landmarks.value : [],
  );
}
