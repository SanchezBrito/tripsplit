import { z } from 'zod';
import { distanceKm } from '@/lib/geo';

export type DestinationPhoto = {
  url: string;
  author: string;
  license: string;
  sourceUrl: string;
};

const HEADERS = { 'Api-User-Agent': 'TripSplit/1.0 (portfolio app)' };
const MAX_DISTANCE_KM = 60;
const MAX_COUNTRY_DISTANCE_KM = 1000;
const WIDTH = 1200;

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

export function enwikiTitle(json: unknown, itemId: string): string | null {
  const parsed = sitelinksSchema.safeParse(json);
  if (!parsed.success) return null;
  return parsed.data.entities[itemId]?.sitelinks?.enwiki?.title ?? null;
}

const NOT_A_PHOTO =
  /(map|topo|relief|location|locator|flag|coat[_ ]of[_ ]arms|escudo|bandera|mapa|satellite|orthographic|globe)/i;

const isPhoto = (file: string) => /\.(jpe?g|webp)$/i.test(file) && !NOT_A_PHOTO.test(file);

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

export function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const IMAGE_HOSTS = /^https:\/\/(upload|thumb)\.wikimedia\.org\//;

export function parseImageInfo(json: unknown): DestinationPhoto | null {
  const parsed = imageInfoSchema.safeParse(json);
  const info = parsed.success ? parsed.data.query.pages[0]?.imageinfo?.[0] : undefined;
  if (!info || !IMAGE_HOSTS.test(info.thumburl)) return null;
  return {
    url: info.thumburl,
    author: stripHtml(info.extmetadata?.Artist?.value ?? '').slice(0, 80) || 'Wikimedia Commons',
    license: stripHtml(info.extmetadata?.LicenseShortName?.value ?? '').slice(0, 40),
    sourceUrl: COMMONS_PAGE.test(info.descriptionurl)
      ? info.descriptionurl
      : 'https://commons.wikimedia.org/',
  };
}

const COMMONS_PAGE = /^https:\/\/commons\.wikimedia\.org\//;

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

export function normalizeName(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

const geosearchSchema = z.object({
  query: z.object({ geosearch: z.array(z.object({ title: z.string() })) }),
});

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
    getJson(wikidata, { action: 'wbgetclaims', entity: article.itemId, property: 'P297' }, signal),
  ]);
  const isCountry = claimValues(isoCode, 'P297').length > 0;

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

export { distanceKm };
