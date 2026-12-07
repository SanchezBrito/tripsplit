import { z } from 'zod';

import { claimValues } from './photo';
import type { DestinationResult } from './search';

const HEADERS = { 'Api-User-Agent': 'TripSplit/1.0 (portfolio app)' };
const WIKIDATA = 'https://www.wikidata.org/w/api.php';
const SEARCH_LIMIT = 8;
const MAX_LANDMARKS = 4;
const MAX_DETAIL = 90;

const VISITABLE_TYPES = new Set(['landmark', 'mountain', 'isle', 'waterbody', 'forest', 'glacier']);

const searchSchema = z.object({
  query: z
    .object({
      pages: z.array(
        z.object({
          index: z.number().optional(),
          title: z.string(),
          description: z.string().optional(),
          coordinates: z
            .array(
              z.object({
                lat: z.number().min(-90).max(90),
                lon: z.number().min(-180).max(180),
                primary: z.boolean().optional(),
                type: z.string().optional(),
              }),
            )
            .optional(),
          pageprops: z
            .object({ wikibase_item: z.string().optional(), disambiguation: z.string().optional() })
            .optional(),
        }),
      ),
    })
    .optional(),
});

export type LandmarkCandidate = {
  itemId: string;
  name: string;
  detail: string;
  lat: number;
  lng: number;
};

export function parseLandmarkSearch(json: unknown): LandmarkCandidate[] {
  const parsed = searchSchema.safeParse(json);
  if (!parsed.success || !parsed.data.query) return [];
  return [...parsed.data.query.pages]
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .flatMap((page) => {
      const itemId = page.pageprops?.wikibase_item;
      const coordinate = page.coordinates?.find((c) => c.primary) ?? page.coordinates?.[0];
      if (
        !itemId ||
        !/^Q\d+$/.test(itemId) ||
        page.pageprops?.disambiguation !== undefined ||
        !coordinate ||
        !VISITABLE_TYPES.has(coordinate.type ?? '')
      ) {
        return [];
      }
      return [
        {
          itemId,
          name: page.title.slice(0, 120),
          detail: (page.description ?? '').slice(0, MAX_DETAIL),
          lat: coordinate.lat,
          lng: coordinate.lon,
        },
      ];
    })
    .slice(0, MAX_LANDMARKS);
}

export function firstItemId(json: unknown, property: string): string | null {
  const value = claimValues(json, property)[0] as { id?: unknown } | undefined;
  return typeof value?.id === 'string' && /^Q\d+$/.test(value.id) ? value.id : null;
}

export function isoCode(json: unknown): string | null {
  const value = claimValues(json, 'P297')[0];
  return typeof value === 'string' && /^[A-Z]{2}$/.test(value) ? value : null;
}

async function getJson(url: string, params: Record<string, string>, signal?: AbortSignal) {
  const query = new URLSearchParams({ format: 'json', origin: '*', ...params });
  const response = await fetch(`${url}?${query.toString()}`, { headers: HEADERS, signal });
  if (!response.ok) throw new Error(`Wikimedia ${response.status}`);
  return (await response.json()) as unknown;
}

const claim = (entity: string, property: string, signal?: AbortSignal) =>
  getJson(WIKIDATA, { action: 'wbgetclaims', entity, property }, signal);

export async function searchLandmarks(
  query: string,
  language: string,
  signal?: AbortSignal,
): Promise<DestinationResult[]> {
  const lang = /^[a-z]{2,3}$/.test(language) ? language : 'en';
  const candidates = parseLandmarkSearch(
    await getJson(
      `https://${lang}.wikipedia.org/w/api.php`,
      {
        action: 'query',
        formatversion: '2',
        generator: 'search',
        gsrsearch: query.trim().slice(0, 80),
        gsrlimit: String(SEARCH_LIMIT),
        prop: 'coordinates|description|pageprops',
        coprop: 'type',
        ppprop: 'wikibase_item|disambiguation',
      },
      signal,
    ),
  );
  if (candidates.length === 0) return [];

  const countries = await Promise.all(
    candidates.map(async (place) => firstItemId(await claim(place.itemId, 'P17', signal), 'P17')),
  );
  const unique = [...new Set(countries.filter((id): id is string => id !== null))];
  const codes = new Map(
    await Promise.all(
      unique.map(async (id) => [id, isoCode(await claim(id, 'P297', signal))] as const),
    ),
  );

  return candidates.flatMap((place, index) => {
    const country = countries[index];
    const countryCode = country ? codes.get(country) : null;
    if (!countryCode) return [];
    return [
      {
        id: `wikidata:${place.itemId}`,
        name: place.name,
        countryCode,
        lat: place.lat,
        lng: place.lng,
        detail: place.detail,
        kind: 'landmark' as const,
      },
    ];
  });
}
