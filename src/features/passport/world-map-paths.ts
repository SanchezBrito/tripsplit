import world from '@/features/globe/world.json';

export const MAP_TOP = 84;
export const MAP_BOTTOM = -58;
export const MAP_WIDTH = 360;
export const MAP_HEIGHT = MAP_TOP - MAP_BOTTOM;
export const MAP_VIEWBOX = `0 ${-MAP_TOP} ${MAP_WIDTH} ${MAP_HEIGHT}`;

export type CountryPath = { iso: string; d: string };

export function project(lng: number, lat: number): { x: number; y: number } {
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

export const COUNTRY_PATHS: CountryPath[] = (
  world.shapes as { iso: string; polygons: number[][][][] }[]
)
  .filter((shape) => shape.iso !== 'AQ')
  .map((shape) => ({
    iso: shape.iso,
    d: shape.polygons.map((rings) => rings.map(ringPath).join('')).join(''),
  }));
