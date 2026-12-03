import world from '@/features/globe/world.json';

/**
 * The world as SVG paths, flat (equirectangular): x = longitude + 180, y = -latitude.
 * Antarctica is left out and the map is cut at these latitudes, so the countries get
 * the space.
 */
export const MAP_TOP = 84;
export const MAP_BOTTOM = -58;
export const MAP_WIDTH = 360;
export const MAP_HEIGHT = MAP_TOP - MAP_BOTTOM;
/** For <Svg viewBox>. */
export const MAP_VIEWBOX = `0 ${-MAP_TOP} ${MAP_WIDTH} ${MAP_HEIGHT}`;

export type CountryPath = { iso: string; d: string };

export function project(lng: number, lat: number): { x: number; y: number } {
  // "0 - lat", not "-lat": the equator must be 0, never -0.
  return { x: lng + 180, y: 0 - lat };
}

function ringPath(ring: number[][]): string {
  return (
    ring
      .map(([lng = 0, lat = 0], index) => {
        const { x, y } = project(lng, lat);
        return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join('') + 'Z'
  );
}

/** One path per country (all its islands together). Built once. */
export const COUNTRY_PATHS: CountryPath[] = (
  world.shapes as { iso: string; polygons: number[][][][] }[]
)
  .filter((shape) => shape.iso !== 'AQ')
  .map((shape) => ({
    iso: shape.iso,
    d: shape.polygons.map((rings) => rings.map(ringPath).join('')).join(''),
  }));
