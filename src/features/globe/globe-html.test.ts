import { describe, expect, it } from '@jest/globals';

import {
  buildGlobeHtml,
  DEFAULT_ALTITUDE,
  GLOBE_GL,
  isValidCoordinate,
  toScriptJson,
} from './globe-html';

const base = {
  initial: { lat: 40, lng: 0 },
  accent: '#FFB547',
  atmosphere: '#7BE0C3',
  ocean: '#D3E4FF',
  land: '#8FB3E6',
  border: '#F4F7FB',
  flightMs: 1200,
  route: '#7BE0C3',
  reduceMotion: false,
};

describe('isValidCoordinate', () => {
  it('accepts real coordinates and rejects the rest', () => {
    expect(isValidCoordinate(38.72, -9.14)).toBe(true);
    expect(isValidCoordinate(91, 0)).toBe(false);
    expect(isValidCoordinate(0, -181)).toBe(false);
    expect(isValidCoordinate(Number.NaN, 0)).toBe(false);
  });
});

describe('toScriptJson', () => {
  it('cannot close the script tag', () => {
    expect(toScriptJson({ x: '</script><script>alert(1)</script>' })).not.toContain('</script>');
  });
});

describe('buildGlobeHtml', () => {
  it('loads the pinned globe.gl with its integrity hash', () => {
    const html = buildGlobeHtml({ ...base, points: [] });
    expect(html).toContain(`src="${GLOBE_GL.url}"`);
    expect(html).toContain(`integrity="${GLOBE_GL.integrity}"`);
  });

  it('drops invalid points', () => {
    const html = buildGlobeHtml({
      ...base,
      points: [
        { id: 'ok', lat: 38.72, lng: -9.14 },
        { id: 'bad', lat: 200, lng: 0 },
      ],
    });
    expect(html).toContain('"id":"ok"');
    expect(html).not.toContain('"id":"bad"');
  });

  it('uses a safe starting altitude', () => {
    const close = buildGlobeHtml({
      ...base,
      initial: { lat: 0, lng: 0, altitude: 1.4 },
      points: [],
    });
    expect(close).toContain('"altitude":1.4');
    const bogus = buildGlobeHtml({
      ...base,
      initial: { lat: 0, lng: 0, altitude: -3 },
      points: [],
    });
    expect(bogus).toContain(`"altitude":${DEFAULT_ALTITUDE}`);
  });

  it('joins trips with routes and respects reduce motion', () => {
    const points = [
      { id: 'a', lat: 38.72, lng: -9.14 },
      { id: 'b', lat: 35.68, lng: 139.65 },
    ];
    const html = buildGlobeHtml({ ...base, points, reduceMotion: true });
    expect(html).toContain('"reduceMotion":true');
    expect(html).toContain('arcsFor(config.points)');
  });

  it('draws the real countries in the theme colors, without photo textures', () => {
    const html = buildGlobeHtml({ ...base, points: [] });
    expect(html).toContain('"land":"#8FB3E6"');
    expect(html).toContain('"countries":[[[[');
    expect(html).not.toContain('blue-marble');
  });
});

describe('globe behaviour', () => {
  it('cannot be dragged and moves by itself', () => {
    const html = buildGlobeHtml({ ...base, points: [] });
    expect(html).toContain('controls.enableRotate = false');
    // Swipes over the globe scroll the screen.
    expect(html).toContain("touchAction = 'pan-y'");
    expect(html).toContain('startTour(TOUR_FIRST_STOP_MS)');
  });
});
