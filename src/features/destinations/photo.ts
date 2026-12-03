import { z } from 'zod';

/**
 * Emblematic photo of a destination, from Wikimedia (free, no API key):
 *  1. Find the city's Wikidata item through its Wikipedia article (in the user's language,
 *     then English). Disambiguation pages are skipped.
 *  2. Check the item's coordinates are near the trip (so "Córdoba" is the right one).
 *  3. Take the item's image (P18): Wikidata keeps a representative photo of each city —
 *     the Sagrada Família for Barcelona, the Eiffel Tower for Paris. If there's none,
 *     use the lead image of the English article.
 *  4. Ask Wikimedia Commons for a resized version and the author and license, which we show.
 * Only the destination name and its coordinates are sent; nothing about the user.
 */

export type DestinationPhoto = {
  /** Resized JPEG served by Wikimedia (upload. or thumb.wikimedia.org). */
  url: string;
  author: string;
  license: string;
  /** Commons page of the file, for the credit link. */
  sourceUrl: string;
};

const HEADERS = { 'Api-User-Agent': 'TripSplit/1.0 (portfolio app)' };
/** The city item must be this close to the trip's coordinates. */
const MAX_DISTANCE_KM = 60;
/** A whole country ("Polonia"): its center can be far from where the search puts it. */
const MAX_COUNTRY_DISTANCE_KM = 1000;
const WIDTH = 1200;

// ---------------------------------------------------------------------------
// Pure helpers (tested)
// ---------------------------------------------------------------------------

const articleSchema = z.object({
  query: z.object({
    pages: z.array(
      z.object({
        missing: z.boolean().optional(),
        pageimage: z.string().optional(),
        pageprops: z
          .object({ wikibase_item: z.string().optional(), disambiguation: z.string().optional() })
          .optional(),
      }),
    ),
  }),
});

export type ArticleInfo = { itemId: string; leadImage: string | null };

/** Wikidata id and lead image of a Wikipedia article; null for missing or ambiguous pages. */
export function parseArticle(json: unknown): ArticleInfo | null {
  const parsed = articleSchema.safeParse(json);
  const page = parsed.success ? parsed.data.query.pages[0] : undefined;
  if (!page || page.missing || page.pageprops?.disambiguation !== undefined) return null;
  const itemId = page.pageprops?.wikibase_item;
  if (!itemId || !/^Q\d+$/.test(itemId)) return null;
  return { itemId, leadImage: page.pageimage ?? null };
}

const claimsSchema = z.object({
  claims: z.record(
    z.string(),
    z.array(
      z.object({
        rank: z.enum(['preferred', 'normal', 'deprecated']).optional(),
        mainsnak: z.object({ datavalue: z.object({ value: z.unknown() }).optional() }),
      }),
    ),
  ),
});

const RANK_ORDER = { preferred: 0, normal: 1, deprecated: 2 } as const;

/**
 * Values of one property in a wbgetclaims answer, the current one first: Wikidata marks it
 * "preferred" (Japan has had several capitals; Tokyo is the preferred one). Deprecated
 * values are dropped.
 */
export function claimValues(json: unknown, property: string): unknown[] {
  const parsed = claimsSchema.safeParse(json);
  if (!parsed.success) return [];
  return (parsed.data.claims[property] ?? [])
    .filter((claim) => claim.rank !== 'deprecated')
    .sort((a, b) => RANK_ORDER[a.rank ?? 'normal'] - RANK_ORDER[b.rank ?? 'normal'])
    .flatMap((claim) => (claim.mainsnak.datavalue ? [claim.mainsnak.datavalue.value] : []));
}

const sitelinksSchema = z.object({
  entities: z.record(
    z.string(),
    z.object({ sitelinks: z.record(z.string(), z.object({ title: z.string() })).optional() }),
  ),
});

/** Title of the English Wikipedia article of a Wikidata item. */
export function enwikiTitle(json: unknown, itemId: string): string | null {
  const parsed = sitelinksSchema.safeParse(json);
  if (!parsed.success) return null;
  return parsed.data.entities[itemId]?.sitelinks?.enwiki?.title ?? null;
}

/** Great-circle distance in km. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Maps, flags and coats of arms are not the photo of a place. */
const NOT_A_PHOTO =
  /(map|topo|relief|location|locator|flag|coat[_ ]of[_ ]arms|escudo|bandera|mapa|satellite|orthographic|globe)/i;

const isPhoto = (file: string) => /\.(jpe?g|webp)$/i.test(file) && !NOT_A_PHOTO.test(file);

/** Prefers the item's own photos (P18), then the article's lead image. Maps, flags, SVGs and PNGs are skipped. */
export function pickImage(itemImages: unknown[], leadImage: string | null): string | null {
  const files = itemImages.filter((value): value is string => typeof value === 'string');
  return files.find(isPhoto) ?? (leadImage && isPhoto(leadImage) ? leadImage : null);
}

const imageInfoSchema = z.object({
  query: z.object({
    pages: z.array(
      z.object({
        imageinfo: z
          .array(
            z.object({
              thumburl: z.string(),
              descriptionurl: z.string(),
              extmetadata: z
                .object({
                  Artist: z.object({ value: z.string() }).optional(),
                  LicenseShortName: z.object({ value: z.string() }).optional(),
                })
                .optional(),
            }),
          )
          .optional(),
      }),
    ),
  }),
});

/** Turns "<a href=...>Jane Doe</a>" into "Jane Doe". */
export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Wikimedia's own image hosts: nothing else is ever loaded. */
const IMAGE_HOSTS = /^https:\/\/(upload|thumb)\.wikimedia\.org\//;

/** Thumbnail URL and credit from Commons; only https URLs on Wikimedia's image hosts are accepted. */
export function parseImageInfo(json: unknown): DestinationPhoto | null {
  const parsed = imageInfoSchema.safeParse(json);
  const info = parsed.success ? parsed.data.query.pages[0]?.imageinfo?.[0] : undefined;
  if (!info || !IMAGE_HOSTS.test(info.thumburl)) return null;
  return {
    url: info.thumburl,
    author: stripHtml(info.extmetadata?.Artist?.value ?? '').slice(0, 80) || 'Wikimedia Commons',
    license: stripHtml(info.extmetadata?.LicenseShortName?.value ?? '').slice(0, 40),
    // The credit opens this page: only Commons is ever linked, whatever the answer says.
    sourceUrl: COMMONS_PAGE.test(info.descriptionurl)
      ? info.descriptionurl
      : 'https://commons.wikimedia.org/',
  };
}

const COMMONS_PAGE = /^https:\/\/commons\.wikimedia\.org\//;

// ---------------------------------------------------------------------------
// Network
// ---------------------------------------------------------------------------

async function getJson(url: string, params: Record<string, string>, signal?: AbortSignal) {
  const query = new URLSearchParams({ format: 'json', origin: '*', ...params });
  const response = await fetch(`${url}?${query.toString()}`, { headers: HEADERS, signal });
  if (!response.ok) throw new Error(`Wikimedia ${response.status}`);
  return (await response.json()) as unknown;
}

async function articleByTitle(lang: string, title: string, signal?: AbortSignal) {
  const json = await getJson(
    `https://${lang}.wikipedia.org/w/api.php`,
    {
      action: 'query',
      formatversion: '2',
      redirects: '1',
      titles: title,
      prop: 'pageimages|pageprops',
      piprop: 'name',
      ppprop: 'wikibase_item|disambiguation',
    },
    signal,
  );
  return parseArticle(json);
}

/** "Córdoba" -> "cordoba": compares names ignoring case and accents. */
export function normalizeName(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

const geosearchSchema = z.object({
  query: z.object({ geosearch: z.array(z.object({ title: z.string() })) }),
});

/**
 * For ambiguous names ("Cuenca" is also a city in Ecuador): the closest article to the
 * trip's coordinates whose title starts with the destination name ("Cuenca, Spain").
 */
export function pickNearbyTitle(json: unknown, name: string): string | null {
  const parsed = geosearchSchema.safeParse(json);
  if (!parsed.success) return null;
  const wanted = normalizeName(name);
  return (
    parsed.data.query.geosearch.find((page) => normalizeName(page.title).startsWith(wanted))
      ?.title ?? null
  );
}

async function findArticle(
  destination: { name: string; lat: number; lng: number },
  language: string,
  signal?: AbortSignal,
) {
  const languages = [...new Set([language, 'en'])];
  for (const lang of languages) {
    const article = await articleByTitle(lang, destination.name, signal);
    if (article) return article;
  }
  // Plan B: search around the coordinates.
  for (const lang of languages) {
    const nearby = await getJson(
      `https://${lang}.wikipedia.org/w/api.php`,
      {
        action: 'query',
        list: 'geosearch',
        gscoord: `${destination.lat}|${destination.lng}`,
        gsradius: '10000',
        gslimit: '50',
      },
      signal,
    );
    const title = pickNearbyTitle(nearby, destination.name);
    if (title) {
      const article = await articleByTitle(lang, title, signal);
      if (article) return article;
    }
  }
  // Plan C: a full-text search, for names that are not an article title
  // ("Disneyland Paris Parc"). The distance check afterwards rejects a wrong match.
  for (const lang of languages) {
    const found = await getJson(
      `https://${lang}.wikipedia.org/w/api.php`,
      { action: 'query', list: 'search', srsearch: destination.name, srlimit: '1' },
      signal,
    );
    const title = firstSearchTitle(found);
    if (title) {
      const article = await articleByTitle(lang, title, signal);
      if (article) return article;
    }
  }
  return null;
}

const textSearchSchema = z.object({
  query: z.object({ search: z.array(z.object({ title: z.string() })) }),
});

/** Title of the first full-text search hit, or null. */
export function firstSearchTitle(json: unknown): string | null {
  const parsed = textSearchSchema.safeParse(json);
  return parsed.success ? (parsed.data.query.search[0]?.title ?? null) : null;
}

export async function fetchDestinationPhoto(
  destination: { name: string; lat: number; lng: number },
  language: string,
  signal?: AbortSignal,
): Promise<DestinationPhoto | null> {
  const article = await findArticle(
    { ...destination, name: destination.name.slice(0, 120) },
    language,
    signal,
  );
  if (!article) return null;

  const wikidata = 'https://www.wikidata.org/w/api.php';
  const [coords, images, isoCode] = await Promise.all([
    getJson(wikidata, { action: 'wbgetclaims', entity: article.itemId, property: 'P625' }, signal),
    getJson(wikidata, { action: 'wbgetclaims', entity: article.itemId, property: 'P18' }, signal),
    // Countries have an ISO 3166 code (P297).
    getJson(wikidata, { action: 'wbgetclaims', entity: article.itemId, property: 'P297' }, signal),
  ]);
  const isCountry = claimValues(isoCode, 'P297').length > 0;

  // The article must be about a place near the trip (avoids a namesake on another continent).
  const location = claimValues(coords, 'P625')[0] as
    { latitude?: number; longitude?: number } | undefined;
  if (
    typeof location?.latitude !== 'number' ||
    typeof location.longitude !== 'number' ||
    distanceKm(destination, { lat: location.latitude, lng: location.longitude }) >
      (isCountry ? MAX_COUNTRY_DISTANCE_KM : MAX_DISTANCE_KM)
  ) {
    return null;
  }

  let file = pickImage(claimValues(images, 'P18'), article.leadImage);
  // A country often only has maps or satellite pictures: use its capital's photo instead
  // (Japan -> Tokyo).
  if (!file && isCountry) {
    const capital = claimValues(
      await getJson(
        wikidata,
        { action: 'wbgetclaims', entity: article.itemId, property: 'P36' },
        signal,
      ),
      'P36',
    )[0] as { id?: string } | undefined;
    if (capital?.id && /^Q\d+$/.test(capital.id)) {
      const capitalImages = await getJson(
        wikidata,
        { action: 'wbgetclaims', entity: capital.id, property: 'P18' },
        signal,
      );
      file = pickImage(claimValues(capitalImages, 'P18'), null);
      // Last resort: the lead image of the capital's English article.
      if (!file) {
        const links = await getJson(
          wikidata,
          { action: 'wbgetentities', ids: capital.id, props: 'sitelinks', sitefilter: 'enwiki' },
          signal,
        );
        const title = enwikiTitle(links, capital.id);
        const capitalArticle = title ? await articleByTitle('en', title, signal) : null;
        file = pickImage([], capitalArticle?.leadImage ?? null);
      }
    }
  }
  if (!file) return null;

  const info = await getJson(
    'https://commons.wikimedia.org/w/api.php',
    {
      action: 'query',
      formatversion: '2',
      titles: `File:${file}`,
      prop: 'imageinfo',
      iiprop: 'url|extmetadata',
      iiurlwidth: String(WIDTH),
      iiextmetadatafilter: 'Artist|LicenseShortName',
    },
    signal,
  );
  return parseImageInfo(info);
}
