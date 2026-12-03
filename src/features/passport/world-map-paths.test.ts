import { describe, expect, it } from '@jest/globals';

import { COUNTRY_PATHS, project } from './world-map-paths';

describe('world map', () => {
  it('places longitude 0 / latitude 0 in the middle, north up', () => {
    expect(project(0, 0)).toEqual({ x: 180, y: 0 });
    expect(project(-180, 40)).toEqual({ x: 0, y: -40 });
  });

  it('has one closed path per country, without Antarctica', () => {
    const spain = COUNTRY_PATHS.find((country) => country.iso === 'ES');
    expect(spain?.d).toMatch(/^M[\d.]+ -[\d.]+L/);
    expect(spain?.d.endsWith('Z')).toBe(true);
    expect(COUNTRY_PATHS.some((country) => country.iso === 'AQ')).toBe(false);
  });
});
