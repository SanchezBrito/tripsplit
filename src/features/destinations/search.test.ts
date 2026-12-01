import { describe, expect, it } from '@jest/globals';

import { parseSearchResponse } from './search';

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
