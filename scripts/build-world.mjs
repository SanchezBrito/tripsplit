import { readFileSync, writeFileSync } from 'node:fs';

const [shapesPath, metaPath] = process.argv.slice(2);
if (!shapesPath || !metaPath) {
  console.error('Usage: node scripts/build-world.mjs <110m.geojson> <50m.geojson>');
  process.exit(1);
}

const CONTINENTS = {
  Europe: 'EU',
  Asia: 'AS',
  Africa: 'AF',
  'North America': 'NA',
  'South America': 'SA',
  Oceania: 'OC',
  Antarctica: 'AN',
};
const OCEAN_ISLANDS = {
  SC: 'AF',
  MU: 'AF',
  MV: 'AS',
  IO: 'AS',
  TF: 'AN',
  HM: 'AN',
  SH: 'AF',
  GS: 'AN',
};

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const iso = (feature) => feature.properties.ISO_A2_EH;
const valid = (code) => /^[A-Z]{2}$/.test(code);

const continents = {};
for (const feature of read(metaPath).features) {
  const code = iso(feature);
  if (!valid(code)) continue;
  const continent = OCEAN_ISLANDS[code] ?? CONTINENTS[feature.properties.CONTINENT];
  if (!continent) throw new Error(`No continent for ${code}`);
  continents[code] = continent;
}

const round = (n) => Math.round(n * 10) / 10;
const ring = (points) => points.map(([lng, lat]) => [round(lng), round(lat)]);

const shapes = [];
for (const feature of read(shapesPath).features) {
  const code = iso(feature);
  if (!valid(code)) continue;
  const { type, coordinates } = feature.geometry;
  const polygons = type === 'Polygon' ? [coordinates] : coordinates;
  shapes.push({ iso: code, polygons: polygons.map((rings) => rings.map(ring)) });
}
shapes.sort((a, b) => a.iso.localeCompare(b.iso));

writeFileSync(
  new URL('../src/features/globe/world.json', import.meta.url),
  `${JSON.stringify({ continents, shapes })}\n`,
);
console.log(
  `${shapes.length} shapes, ${Object.keys(continents).length} countries with a continent`,
);
