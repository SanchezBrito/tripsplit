import { describe, expect, it } from '@jest/globals';

import {
  isTownOrRegion,
  mergeResults,
  parseSearchResponse,
  type DestinationResult,
} from './search';

describe('parseSearchResponse', () => {
  it('maps places to destinations with a readable detail', () => {
    const results = parseSearchResponse({
      results: [
        {
          id: 2267057,
          name: 'Lisboa',
          latitude: 38.71667,
          longitude: -9.13333,
          country_code: 'PT',
          country: 'Portugal',
          admin1: 'Lisboa',
        },
      ],
    });
    expect(results).toEqual([
      {
        id: '2267057',
        name: 'Lisboa',
        countryCode: 'PT',
        lat: 38.71667,
        lng: -9.13333,
        detail: 'Portugal',
        kind: 'place',
      },
    ]);
  });

  it('drops places without a country and survives odd responses', () => {
    expect(
      parseSearchResponse({ results: [{ id: 1, name: 'Sea', latitude: 0, longitude: 0 }] }),
    ).toEqual([]);
    expect(parseSearchResponse({})).toEqual([]);
    expect(parseSearchResponse('<html>')).toEqual([]);
    expect(
      parseSearchResponse({
        results: [{ id: 1, name: 'X', latitude: 500, longitude: 0, country_code: 'ES' }],
      }),
    ).toEqual([]);
  });
});

describe('isTownOrRegion', () => {
  it('tells towns and regions from parks and peaks', () => {
    expect(isTownOrRegion('PPLC')).toBe(true);
    expect(isTownOrRegion('ADM2')).toBe(true);
    expect(isTownOrRegion(undefined)).toBe(true);
    // "PRK" (park) also starts with P: it must not count as a town.
    expect(isTownOrRegion('PRK')).toBe(false);
    expect(isTownOrRegion('PK')).toBe(false);
  });
});

describe('mergeResults', () => {
  const result = (
    name: string,
    kind: DestinationResult['kind'],
    lat = 0,
    lng = 0,
  ): DestinationResult => ({ id: name, name, kind, lat, lng, countryCode: 'ES', detail: '' });

  it('puts an exact famous place first, then the main town, then related places', () => {
    const merged = mergeResults(
      'yellowstone',
      [result('Yellowstone', 'place', 1, 1), result('Yellowstone', 'place', 2, 2)],
      [
        result('Parque nacional de Yellowstone', 'landmark', 44, -110),
        result('Old Faithful', 'landmark', 44.4, -110.8),
      ],
    );
    expect(merged.map((r) => r.name)).toEqual([
      'Yellowstone',
      'Parque nacional de Yellowstone',
      'Yellowstone',
      'Old Faithful',
    ]);
    expect(
      mergeResults(
        'Alhambra',
        [result('Alhambra', 'place', 34, -118)],
        [result('Alhambra', 'landmark', 37, -3)],
      )[0]?.kind,
    ).toBe('landmark');
  });

  it('drops a park the town search found when Wikipedia has the same place', () => {
    const merged = mergeResults(
      'disneyland paris',
      [result('Disneyland Paris Parc', 'landmark', 48.8726, 2.7768)],
      [result('Disneyland Paris', 'landmark', 48.8687, 2.7818)],
    );
    expect(merged.map((r) => r.name)).toEqual(['Disneyland Paris']);
  });
});
