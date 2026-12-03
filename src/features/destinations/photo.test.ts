import { describe, expect, it } from '@jest/globals';

import {
  claimValues,
  distanceKm,
  enwikiTitle,
  normalizeName,
  parseArticle,
  parseImageInfo,
  pickImage,
  pickNearbyTitle,
  stripHtml,
  firstSearchTitle,
} from './photo';

describe('parseArticle', () => {
  it('reads the Wikidata id and lead image', () => {
    expect(
      parseArticle({
        query: {
          pages: [
            {
              pageimage: 'Evening_light_over_Barcelona.jpg',
              pageprops: { wikibase_item: 'Q1492' },
            },
          ],
        },
      }),
    ).toEqual({ itemId: 'Q1492', leadImage: 'Evening_light_over_Barcelona.jpg' });
  });

  it('skips missing and disambiguation pages', () => {
    expect(parseArticle({ query: { pages: [{ missing: true }] } })).toBeNull();
    expect(
      parseArticle({
        query: { pages: [{ pageprops: { wikibase_item: 'Q1', disambiguation: '' } }] },
      }),
    ).toBeNull();
    expect(parseArticle('<html>')).toBeNull();
  });
});

describe('pickImage', () => {
  it('prefers a photo of the item, then the lead image, never maps or flags', () => {
    expect(pickImage(['Sagrada_Familia.jpg', 'Skyline.jpg'], 'Lead.jpg')).toBe(
      'Sagrada_Familia.jpg',
    );
    expect(pickImage(['Lisboa837.png'], 'Lisbon_(cropped).jpg')).toBe('Lisbon_(cropped).jpg');
    expect(pickImage(['Flag.svg'], 'Map.svg')).toBeNull();
    // Poland: a topographic map comes first, then a real photo.
    expect(pickImage(['Poland topo.jpg', 'Warsaw Old Town Market Square 10.JPG'], null)).toBe(
      'Warsaw Old Town Market Square 10.JPG',
    );
    expect(pickImage(['Coat of arms of X.jpg', 'Mapa de Y.jpg'], null)).toBeNull();
    expect(pickImage([42, null], null)).toBeNull();
  });
});

describe('claimValues', () => {
  it('extracts the values of a property', () => {
    const json = {
      claims: {
        P18: [{ mainsnak: { datavalue: { value: 'A.jpg' } } }, { mainsnak: {} }],
      },
    };
    expect(claimValues(json, 'P18')).toEqual(['A.jpg']);
    expect(claimValues(json, 'P625')).toEqual([]);
    expect(claimValues('nope', 'P18')).toEqual([]);
  });
});

describe('distanceKm', () => {
  it('measures distances on the globe', () => {
    const barcelona = { lat: 41.3874, lng: 2.1686 };
    const madrid = { lat: 40.4168, lng: -3.7038 };
    expect(distanceKm(barcelona, barcelona)).toBe(0);
    expect(Math.round(distanceKm(barcelona, madrid))).toBeGreaterThan(480);
    expect(Math.round(distanceKm(barcelona, madrid))).toBeLessThan(520);
  });
});

describe('parseImageInfo', () => {
  const info = (thumburl: string) => ({
    query: {
      pages: [
        {
          imageinfo: [
            {
              thumburl,
              descriptionurl: 'https://commons.wikimedia.org/wiki/File:A.jpg',
              extmetadata: {
                Artist: { value: '<a href="//x">Jane&nbsp;Doe</a>' },
                LicenseShortName: { value: 'CC BY-SA 4.0' },
              },
            },
          ],
        },
      ],
    },
  });

  it('returns the thumbnail and a clean credit', () => {
    expect(parseImageInfo(info('https://upload.wikimedia.org/a/1200px-A.jpg'))).toEqual({
      url: 'https://upload.wikimedia.org/a/1200px-A.jpg',
      author: 'Jane Doe',
      license: 'CC BY-SA 4.0',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:A.jpg',
    });
  });

  it('accepts the thumbnail host too', () => {
    expect(parseImageInfo(info('https://thumb.wikimedia.org/a/1280px-A.jpg'))?.url).toBe(
      'https://thumb.wikimedia.org/a/1280px-A.jpg',
    );
  });

  it('rejects images from anywhere else', () => {
    expect(parseImageInfo(info('https://evil.example/a.jpg'))).toBeNull();
    expect(parseImageInfo(info('https://thumb.wikimedia.org.evil.example/a.jpg'))).toBeNull();
  });

  it('cleans HTML out of the author', () => {
    expect(stripHtml('<span>Foo</span> &amp; <b>Bar</b>')).toBe('Foo & Bar');
  });
});

describe('pickNearbyTitle', () => {
  it('finds the closest article named like the destination, ignoring accents', () => {
    const json = {
      query: {
        geosearch: [
          { title: 'Mezquita-catedral' },
          { title: 'Cordoba (España)' },
          { title: 'Córdoba Sur' },
        ],
      },
    };
    expect(pickNearbyTitle(json, 'Córdoba')).toBe('Cordoba (España)');
    expect(pickNearbyTitle(json, 'Sevilla')).toBeNull();
    expect(normalizeName(' Córdoba ')).toBe('cordoba');
  });
});

describe('claimValues ranks', () => {
  it('puts the preferred value first and drops deprecated ones', () => {
    const json = {
      claims: {
        P36: [
          { rank: 'normal', mainsnak: { datavalue: { value: { id: 'Q-old' } } } },
          { rank: 'deprecated', mainsnak: { datavalue: { value: { id: 'Q-wrong' } } } },
          { rank: 'preferred', mainsnak: { datavalue: { value: { id: 'Q-tokyo' } } } },
        ],
      },
    };
    expect(claimValues(json, 'P36')).toEqual([{ id: 'Q-tokyo' }, { id: 'Q-old' }]);
  });
});

describe('enwikiTitle', () => {
  it('reads the English article title of an item', () => {
    const json = { entities: { Q597: { sitelinks: { enwiki: { title: 'Lisbon' } } } } };
    expect(enwikiTitle(json, 'Q597')).toBe('Lisbon');
    expect(enwikiTitle(json, 'Q1')).toBeNull();
    expect(enwikiTitle('oops', 'Q597')).toBeNull();
  });
});

describe('parseImageInfo credit link', () => {
  it('only links to Wikimedia Commons', () => {
    const answer = (descriptionurl: string) => ({
      query: {
        pages: [
          {
            imageinfo: [
              { thumburl: 'https://upload.wikimedia.org/a/1280px-A.jpg', descriptionurl },
            ],
          },
        ],
      },
    });
    expect(parseImageInfo(answer('https://commons.wikimedia.org/wiki/File:A.jpg'))?.sourceUrl).toBe(
      'https://commons.wikimedia.org/wiki/File:A.jpg',
    );
    expect(parseImageInfo(answer('https://evil.example/phish'))?.sourceUrl).toBe(
      'https://commons.wikimedia.org/',
    );
  });
});

describe('firstSearchTitle', () => {
  it('returns the first full-text hit', () => {
    expect(
      firstSearchTitle({ query: { search: [{ title: 'Disneyland Paris' }, { title: 'X' }] } }),
    ).toBe('Disneyland Paris');
    expect(firstSearchTitle({ query: { search: [] } })).toBeNull();
    expect(firstSearchTitle('<html>')).toBeNull();
  });
});
