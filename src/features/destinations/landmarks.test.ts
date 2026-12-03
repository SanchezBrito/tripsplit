import { describe, expect, it } from '@jest/globals';

import { firstItemId, isoCode, parseLandmarkSearch } from './landmarks';

describe('parseLandmarkSearch', () => {
  it('keeps visitable places with coordinates, in search order', () => {
    const results = parseLandmarkSearch({
      query: {
        pages: [
          {
            index: 2,
            title: 'Estación de Salou-Port Aventura',
            coordinates: [{ lat: 41.08, lon: 1.14, primary: true, type: 'railwaystation' }],
            pageprops: { wikibase_item: 'Q3097333' },
          },
          {
            index: 3,
            title: 'PortAventura Park',
            description: 'parque temático de España',
            coordinates: [{ lat: 41.0877, lon: 1.1577, primary: true, type: 'landmark' }],
            pageprops: { wikibase_item: 'Q58051219' },
          },
          {
            index: 1,
            title: 'PortAventura World',
            description: 'complejo turístico situado en Salou',
            coordinates: [{ lat: 41.0847, lon: 1.1513, primary: true, type: 'landmark' }],
            pageprops: { wikibase_item: 'Q908792' },
          },
          { index: 4, title: 'Línea RT2', pageprops: { wikibase_item: 'Q9025898' } },
        ],
      },
    });
    expect(results).toEqual([
      {
        itemId: 'Q908792',
        name: 'PortAventura World',
        detail: 'complejo turístico situado en Salou',
        lat: 41.0847,
        lng: 1.1513,
      },
      {
        itemId: 'Q58051219',
        name: 'PortAventura Park',
        detail: 'parque temático de España',
        lat: 41.0877,
        lng: 1.1577,
      },
    ]);
  });

  it('skips disambiguation pages, bad ids and odd answers', () => {
    const page = {
      title: 'Disneyland',
      coordinates: [{ lat: 1, lon: 1, primary: true, type: 'landmark' }],
    };
    expect(
      parseLandmarkSearch({
        query: {
          pages: [
            { ...page, pageprops: { wikibase_item: 'Q1', disambiguation: '' } },
            { ...page, pageprops: { wikibase_item: 'nope' } },
          ],
        },
      }),
    ).toEqual([]);
    expect(parseLandmarkSearch({})).toEqual([]);
    expect(parseLandmarkSearch('<html>')).toEqual([]);
  });
});

describe('country lookup', () => {
  const claims = (property: string, value: unknown) => ({
    claims: { [property]: [{ rank: 'normal', mainsnak: { datavalue: { value } } }] },
  });

  it('reads the country item and its ISO code', () => {
    expect(firstItemId(claims('P17', { id: 'Q142' }), 'P17')).toBe('Q142');
    expect(isoCode(claims('P297', 'FR'))).toBe('FR');
  });

  it('rejects anything that is not a valid id or code', () => {
    expect(firstItemId(claims('P17', { id: 'DROP TABLE' }), 'P17')).toBeNull();
    expect(isoCode(claims('P297', 'france'))).toBeNull();
    expect(isoCode({})).toBeNull();
  });
});
